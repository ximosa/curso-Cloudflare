---
title: Crear un sistema sencillo de gestión de archivos
description: Integra R2 y D1 en un mini gestor de archivos con subida validada, listado por usuario, descarga segura y borrado sincronizado.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 11
level: Intermedio
duration: 18 min
---

## Objetivos de aprendizaje

- Unir subida (`POST`), listado (`GET`), descarga (`GET /:id`) y borrado (`DELETE /:id`) en un solo flujo cohesivo.
- Respetar aislamiento por usuario y límites de cuota de almacenamiento.

## Explicación técnica

Un sistema sencillo de gestión de archivos reutiliza todo lo aprendido en el Módulo 06:
- **D1** guarda propiedad (`user_id`), tamaño (`size_bytes`), tipo MIME real y nombre original.
- **R2** guarda el binario bajo una clave UUID inmutable.
- **Worker** valida la firma binaria, comprueba la cuota disponible y sirve descargas seguras.

## Ejemplo de código

```ts title="src/routes/file-manager.ts"
import { validateUploadedFile } from '../lib/validate-upload';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const USER_QUOTA_BYTES = 50 * 1024 * 1024; // 50 MB por usuario

export interface FileRecord {
	id: string;
	original_name: string;
	mime_type: string;
	size_bytes: number;
	r2_key: string;
	created_at: string;
}

export async function listFiles(db: D1Database, userId: string): Promise<Response> {
	const { results } = await db
		.prepare(
			`SELECT id, original_name, mime_type, size_bytes, created_at
			 FROM files
			 WHERE user_id = ?
			 ORDER BY created_at DESC
			 LIMIT 50`
		)
		.bind(userId)
		.all<Omit<FileRecord, 'r2_key'>>();

	const usage = await db
		.prepare('SELECT COALESCE(SUM(size_bytes), 0) AS usedBytes FROM files WHERE user_id = ?')
		.bind(userId)
		.first<{ usedBytes: number }>();

	return Response.json({
		data: results,
		quota: {
			usedBytes: usage?.usedBytes ?? 0,
			maxBytes: USER_QUOTA_BYTES,
		},
	});
}

export async function createFile(
	request: Request,
	env: { DB: D1Database; MEDIA: R2Bucket },
	userId: string
): Promise<Response> {
	const formData = await request.formData();
	const file = formData.get('file');
	if (!(file instanceof File)) {
		return Response.json({ error: 'Archivo requerido' }, { status: 400 });
	}

	let detected: { mime: string; ext: string };
	try {
		detected = await validateUploadedFile(file, MAX_FILE_BYTES);
	} catch {
		return Response.json({ error: 'Archivo inválido o supera 5 MB' }, { status: 400 });
	}

	// Comprobar cuota del usuario en D1
	const usage = await env.DB.prepare(
		'SELECT COALESCE(SUM(size_bytes), 0) AS usedBytes FROM files WHERE user_id = ?'
	)
		.bind(userId)
		.first<{ usedBytes: number }>();

	if ((usage?.usedBytes ?? 0) + file.size > USER_QUOTA_BYTES) {
		return Response.json({ error: 'Cuota de almacenamiento superada' }, { status: 409 });
	}

	const id = crypto.randomUUID();
	const r2Key = `users/${userId}/${id}.${detected.ext}`;

	await env.MEDIA.put(r2Key, file.stream(), {
		httpMetadata: {
			contentType: detected.mime,
			cacheControl: 'private, max-age=3600',
		},
	});

	await env.DB.prepare(
		`INSERT INTO files (id, user_id, r2_key, original_name, mime_type, size_bytes)
		 VALUES (?, ?, ?, ?, ?, ?)`
	)
		.bind(id, userId, r2Key, file.name.slice(0, 120), detected.mime, file.size)
		.run();

	return Response.json(
		{
			data: {
				id,
				name: file.name.slice(0, 120),
				mimeType: detected.mime,
				sizeBytes: file.size,
			},
		},
		{ status: 201 }
	);
}
```

## Explicación del código

1. Cada archivo se aísla bajo `users/${userId}/${id}.${ext}` y exige coincidencia de `user_id` en D1 para listar o descargar.
2. `USER_QUOTA_BYTES` protege tu presupuesto de almacenamiento frente a subidas abusivas.
3. `cacheControl: 'private, max-age=3600'` evita que cachés compartidas almacenen archivos de un usuario.

## Aplicación práctica

Conecta estas dos funciones junto con `handleDownload` y `deleteUserFile` (de lecciones previas) para disponer de un gestor de documentos completo listo para integrar en un panel Astro.

## Errores habituales

- **No limpiar el objeto en R2 si falla el `INSERT` en D1**: envuelve el `INSERT` en un `try/catch` y llama `await env.MEDIA.delete(r2Key)` antes de relanzar el error.

## Buenas prácticas

- Comprueba cuota antes de subir y aplica borrado en D1 + R2 al eliminar.
- Utiliza URLs por ID (`/api/files/:id/download`), nunca rutas crudas de R2.

## Ejercicio propuesto

Añade el bloque `try/catch` compensatorio en `createFile` para borrar `r2Key` de R2 en caso de que falle el `INSERT` en D1.

## Resumen

Combinando D1 para índices/permisos/cuotas y R2 para objetos binarios validados obtienes un gestor de archivos robusto, seguro y económico en Cloudflare Workers.

## Documentación oficial

- [Cloudflare R2 Documentation](https://developers.cloudflare.com/r2/)
- [Cloudflare D1 Documentation](https://developers.cloudflare.com/d1/)
