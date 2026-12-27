---
title: "Proyecto 3: Sistema de almacenamiento de imágenes con R2 y Workers"
description: Construye un servicio completo de subida, validación binaria (magic bytes), metadatos en D1, entrega con ETag/304 y borrado seguro sobre Cloudflare R2.
module: Aplicaciones reales
moduleNumber: 9
moduleSlug: 09-aplicaciones-reales
order: 3
level: Avanzado
duration: 45 min
kind: proyecto
---

## Objetivos de aprendizaje

- Implementar un servicio real de almacenamiento de imágenes combinando R2 (binarios) y D1 (índice).
- Validar el formato binario real (*magic bytes*) y servir imágenes con caché `immutable` y `ETag`.

## Arquitectura del proyecto

- `POST /api/images` — protegido por token Bearer, valida firma real (PNG/JPEG/WebP), guarda en R2 y registra en D1.
- `GET /api/images` — devuelve listado paginado de metadatos.
- `GET /img/:id` — público, streaming desde R2 con `ETag`, `304 Not Modified` y `nosniff`.
- `DELETE /api/images/:id` — protegido, borra en D1 y R2.

## Configuración y esquema

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "imagenes-r2-worker",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"r2_buckets": [
		{ "binding": "IMAGES_BUCKET", "bucket_name": "curso-imagenes" }
	],
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "imagenes-db",
			"database_id": "<DATABASE_ID>",
			"migrations_dir": "migrations"
		}
	]
}
```

```sql title="migrations/0001_images.sql"
CREATE TABLE images (
	id TEXT PRIMARY KEY,
	r2_key TEXT NOT NULL UNIQUE,
	mime_type TEXT NOT NULL,
	size_bytes INTEGER NOT NULL,
	alt_text TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX idx_images_created ON images (created_at DESC);
```

## Código completo

```ts title="src/index.ts"
export interface Env {
	DB: D1Database;
	IMAGES_BUCKET: R2Bucket;
	UPLOAD_TOKEN: string;
}

const MAX_BYTES = 5 * 1024 * 1024;
const imgPattern = new URLPattern({ pathname: '/img/:id' });
const apiItemPattern = new URLPattern({ pathname: '/api/images/:id' });

function detectImageType(bytes: Uint8Array): { mime: string; ext: string } | null {
	if (bytes.length < 12) return null;
	if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
		return { mime: 'image/png', ext: 'png' };
	}
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return { mime: 'image/jpeg', ext: 'jpg' };
	}
	const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
	const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
	if (riff === 'RIFF' && webp === 'WEBP') {
		return { mime: 'image/webp', ext: 'webp' };
	}
	return null;
}

function authorized(request: Request, token: string): boolean {
	return request.headers.get('Authorization') === `Bearer ${token}`;
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		// Entrega pública cacheable
		const imgMatch = imgPattern.exec(request.url);
		if (imgMatch && (request.method === 'GET' || request.method === 'HEAD')) {
			const id = imgMatch.pathname.groups.id ?? '';
			const row = await env.DB.prepare('SELECT r2_key FROM images WHERE id = ?')
				.bind(id)
				.first<{ r2_key: string }>();

			if (!row) return new Response('No encontrada', { status: 404 });

			if (request.method === 'HEAD') {
				const meta = await env.IMAGES_BUCKET.head(row.r2_key);
				if (!meta) return new Response(null, { status: 404 });
				const h = new Headers();
				meta.writeHttpMetadata(h);
				h.set('ETag', meta.httpEtag);
				h.set('Content-Length', String(meta.size));
				return new Response(null, { headers: h });
			}

			const obj = await env.IMAGES_BUCKET.get(row.r2_key, { onlyIf: request.headers });
			if (!obj) return new Response('No encontrada', { status: 404 });

			const headers = new Headers();
			obj.writeHttpMetadata(headers);
			headers.set('ETag', obj.httpEtag);
			headers.set('X-Content-Type-Options', 'nosniff');

			if (!('body' in obj) || obj.body === null) {
				return new Response(null, { status: 304, headers });
			}
			return new Response(obj.body, { headers });
		}

		// Endpoints de gestión protegidos
		if (url.pathname.startsWith('/api/images') && !authorized(request, env.UPLOAD_TOKEN)) {
			return Response.json({ error: 'No autorizado' }, { status: 401 });
		}

		if (url.pathname === '/api/images' && request.method === 'GET') {
			const { results } = await env.DB.prepare(
				'SELECT id, mime_type, size_bytes, alt_text, created_at FROM images ORDER BY created_at DESC LIMIT 50'
			).all();
			return Response.json({ data: results });
		}

		if (url.pathname === '/api/images' && request.method === 'POST') {
			const form = await request.formData();
			const file = form.get('file');
			const alt = String(form.get('alt') ?? '').trim().slice(0, 180);

			if (!(file instanceof File)) {
				return Response.json({ error: 'Campo "file" requerido' }, { status: 400 });
			}
			if (file.size === 0 || file.size > MAX_BYTES) {
				return Response.json({ error: 'Tamaño permitido: hasta 5 MB' }, { status: 400 });
			}

			const sig = detectImageType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
			if (!sig) {
				return Response.json({ error: 'Solo se admiten imágenes PNG, JPEG o WebP válidas' }, { status: 415 });
			}

			const id = crypto.randomUUID();
			const r2Key = `img/${id}.${sig.ext}`;

			await env.IMAGES_BUCKET.put(r2Key, file.stream(), {
				httpMetadata: {
					contentType: sig.mime,
					cacheControl: 'public, max-age=31536000, immutable',
				},
			});

			try {
				await env.DB.prepare(
					'INSERT INTO images (id, r2_key, mime_type, size_bytes, alt_text) VALUES (?, ?, ?, ?, ?)'
				)
					.bind(id, r2Key, sig.mime, file.size, alt)
					.run();
			} catch (err) {
				await env.IMAGES_BUCKET.delete(r2Key);
				throw err;
			}

			return Response.json(
				{ data: { id, url: `/img/${id}`, mimeType: sig.mime, sizeBytes: file.size, alt } },
				{ status: 201 }
			);
		}

		const delMatch = apiItemPattern.exec(request.url);
		if (delMatch && request.method === 'DELETE') {
			const id = delMatch.pathname.groups.id ?? '';
			const row = await env.DB.prepare('SELECT r2_key FROM images WHERE id = ?')
				.bind(id)
				.first<{ r2_key: string }>();

			if (!row) return Response.json({ error: 'Imagen no encontrada' }, { status: 404 });

			await env.DB.prepare('DELETE FROM images WHERE id = ?').bind(id).run();
			await env.IMAGES_BUCKET.delete(row.r2_key);
			return new Response(null, { status: 204 });
		}

		return Response.json({ error: 'Ruta no encontrada' }, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
```

## Pruebas

```bash
curl -i -X POST http://localhost:8787/api/images \
  -H "Authorization: Bearer dev-token" \
  -F "file=@./ejemplo.webp" \
  -F "alt=Portada de prueba"

curl -i http://localhost:8787/img/<ID_DEVUELTO>
```

## Despliegue

```bash
npx wrangler r2 bucket create curso-imagenes
npx wrangler d1 create imagenes-db
npx wrangler d1 migrations apply imagenes-db --remote
npx wrangler secret put UPLOAD_TOKEN
npx wrangler deploy
```

## Errores habituales y ejercicio de ampliación

- Usa `timingSafeEqual` (como en el Proyecto 1) para la comparación de `UPLOAD_TOKEN` en producción.
- **Ejercicio**: añade soporte de `caches.default` dentro de `GET /img/:id` para acelerar entregas públicas repetidas.

## Resumen

Este proyecto combina validación binaria real, compensación automática si falla D1, entrega por streaming con `ETag`/`304` y limpieza coordinada en borrados sobre R2.

## Documentación oficial

- [Cloudflare R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/)
