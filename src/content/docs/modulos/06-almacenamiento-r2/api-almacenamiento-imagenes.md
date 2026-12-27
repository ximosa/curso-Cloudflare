---
title: Crear una API para almacenamiento de imágenes
description: Diseña una API completa en Workers para subir, listar, consultar y borrar imágenes en Cloudflare R2 con validación MIME y caché inmutable.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 8
level: Intermedio
duration: 16 min
---

## Objetivos de aprendizaje

- Combinar subida, validación, almacenamiento de metadatos y entrega cacheable en una API de imágenes.
- Servir URLs inmutables (`/img/:id`) con caché larga para máximo rendimiento.

## Explicación técnica

Una API de imágenes profesional separa el **endpoint de subida** (autenticado, validado, con límite de tamaño) del **endpoint de lectura** (rápido, cacheable, con `ETag` y `Cache-Control: immutable`).

## Ejemplo de código

```ts title="src/routes/images.ts"
const ALLOWED_TYPES = new Map<string, string>([
	['image/jpeg', 'jpg'],
	['image/png', 'png'],
	['image/webp', 'webp'],
	['image/avif', 'avif'],
]);

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export async function uploadImage(
	request: Request,
	env: { MEDIA: R2Bucket; DB: D1Database },
	userId: string
): Promise<Response> {
	const formData = await request.formData();
	const file = formData.get('image');
	const alt = String(formData.get('alt') ?? '').trim().slice(0, 180);

	if (!(file instanceof File)) {
		return Response.json({ error: 'Debes adjuntar el campo "image"' }, { status: 400 });
	}
	const ext = ALLOWED_TYPES.get(file.type);
	if (!ext) {
		return Response.json({ error: 'Formato permitido: JPEG, PNG, WebP o AVIF' }, { status: 415 });
	}
	if (file.size === 0 || file.size > MAX_IMAGE_BYTES) {
		return Response.json({ error: 'Tamaño máximo permitido: 4 MB' }, { status: 400 });
	}

	const id = crypto.randomUUID();
	const r2Key = `images/${id}.${ext}`;

	await env.MEDIA.put(r2Key, file.stream(), {
		httpMetadata: {
			contentType: file.type,
			cacheControl: 'public, max-age=31536000, immutable',
		},
	});

	await env.DB.prepare(
		'INSERT INTO images (id, user_id, r2_key, mime_type, size_bytes, alt_text) VALUES (?, ?, ?, ?, ?, ?)'
	)
		.bind(id, userId, r2Key, file.type, file.size, alt)
		.run();

	return Response.json(
		{ data: { id, url: `/img/${id}`, mimeType: file.type, size: file.size, alt } },
		{ status: 201 }
	);
}

export async function serveImage(
	request: Request,
	env: { MEDIA: R2Bucket; DB: D1Database },
	id: string
): Promise<Response> {
	const meta = await env.DB.prepare('SELECT r2_key FROM images WHERE id = ?')
		.bind(id)
		.first<{ r2_key: string }>();

	if (!meta) {
		return new Response('Imagen no encontrada', { status: 404 });
	}

	const obj = await env.MEDIA.get(meta.r2_key, { onlyIf: request.headers });
	if (!obj) {
		return new Response('Imagen no encontrada', { status: 404 });
	}

	const headers = new Headers();
	obj.writeHttpMetadata(headers);
	headers.set('ETag', obj.httpEtag);
	headers.set('X-Content-Type-Options', 'nosniff');

	if (!('body' in obj) || obj.body === null) {
		return new Response(null, { status: 304, headers });
	}

	return new Response(obj.body, { headers });
}
```

## Explicación del código

1. Cada imagen recibe una clave UUID única: como el contenido nunca cambia bajo el mismo ID, podemos usar `max-age=31536000, immutable`.
2. La tabla `images` en D1 guarda `alt_text` y `user_id` para accesibilidad y control de borrado.
3. No aceptamos `image/svg+xml` sin sanitización estricta, ya que SVG puede contener JavaScript ejecutable.

## Aplicación práctica

En producción, si quieres evitar consultar D1 en cada visita pública a `/img/:id`, puedes mapear directamente la clave o guardar la respuesta en `caches.default` dentro del Worker.

## Errores habituales

- **Aceptar SVG en una API de imágenes sin sanitizarlo**: vector directo de XSS almacenado.
- **Permitir sustituir el contenido de la misma clave manteniendo `immutable`**: los navegadores seguirán mostrando la imagen antigua.

## Buenas prácticas

- Prefiere formatos modernos (`webp`, `avif`) y añade soporte de caché HTTP `immutable`.
- Comprueba los *magic bytes* del archivo (ver siguiente lección) para mayor seguridad.

## Ejercicio propuesto

Añade un endpoint `GET /api/images` autenticado que devuelva las imágenes del usuario paginadas ordenadas por fecha de creación descendente.

## Resumen

Una API de imágenes con R2 y D1 genera claves UUID inmutables, excluye SVG sin sanitizar, guarda metadatos accesibles y aprovecha caché HTTP larga para velocidad máxima.

## Documentación oficial

- [Cloudflare R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/)
