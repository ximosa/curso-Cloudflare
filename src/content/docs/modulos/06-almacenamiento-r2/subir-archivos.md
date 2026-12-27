---
title: Subir archivos a Cloudflare R2
description: Implementa subida de archivos en Cloudflare Workers hacia R2 soportando streaming directo y multipart/form-data con generación de claves seguras.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 4
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Subir archivos a R2 usando `env.MEDIA.put(key, body, options)`.
- Procesar formularios `multipart/form-data` con `File` estándar de la web.
- Generar claves únicas seguras para evitar sobrescrituras accidentales y *path traversal*.

## Explicación técnica

`bucket.put()` acepta `ReadableStream`, `ArrayBuffer`, `Blob`, `string` y `ArrayBufferView`. Siempre que sea posible, evita copiar el archivo entero en memoria y asigna `httpMetadata` (`contentType`, `cacheControl`) en el momento de la subida.

## Ejemplo de código

```ts title="src/routes/upload.ts"
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

const EXT_BY_MIME: Record<string, string> = {
	'image/jpeg': 'jpg',
	'image/png': 'png',
	'image/webp': 'webp',
	'application/pdf': 'pdf',
};

export async function handleUpload(request: Request, bucket: R2Bucket): Promise<Response> {
	const contentType = request.headers.get('Content-Type') ?? '';
	if (!contentType.includes('multipart/form-data')) {
		return Response.json(
			{ error: 'Se esperaba multipart/form-data' },
			{ status: 415 }
		);
	}

	const formData = await request.formData();
	const file = formData.get('file');

	if (!(file instanceof File)) {
		return Response.json({ error: 'Campo "file" obligatorio' }, { status: 400 });
	}

	if (file.size === 0 || file.size > MAX_BYTES) {
		return Response.json(
			{ error: 'El archivo debe pesar entre 1 byte y 5 MB' },
			{ status: 400 }
		);
	}

	const ext = EXT_BY_MIME[file.type];
	if (!ext) {
		return Response.json(
			{ error: 'Tipo de archivo no permitido' },
			{ status: 415 }
		);
	}

	const key = `uploads/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${ext}`;

	const uploaded = await bucket.put(key, file.stream(), {
		httpMetadata: {
			contentType: file.type,
			cacheControl: 'public, max-age=31536000, immutable',
		},
		customMetadata: {
			originalName: file.name.slice(0, 120),
		},
	});

	return Response.json(
		{
			data: {
				key: uploaded.key,
				size: uploaded.size,
				etag: uploaded.httpEtag,
				contentType: file.type,
			},
		},
		{ status: 201 }
	);
}
```

## Explicación del código

1. `file.stream()`: envía el contenido directamente hacia R2 en streaming.
2. `crypto.randomUUID() + ext`: ignora el nombre de archivo enviado por el usuario como ruta de almacenamiento, eliminando colisiones y *path traversal*.
3. `httpMetadata`: garantiza que al servir el archivo luego lleve `Content-Type` y caché óptimos.

## Aplicación práctica

Prueba la subida en local con `curl`:

```bash
curl -i -X POST http://localhost:8787/api/files \
  -F "file=@./foto.webp;type=image/webp"
```

## Errores habituales

- **Guardar archivos usando directamente `file.name`**: un usuario puede sobrescribir el archivo de otro o inyectar `../`.
- **Permitir subidas sin límite de tamaño ni validación de tipo MIME**.

## Buenas prácticas

- Registra `key`, propietario y tamaño en D1 tras una subida exitosa.
- Si el tamaño supera decenas de megabytes, evalúa subida directa mediante URLs prefirmadas S3 para no pasar el tráfico por el Worker.

## Ejercicio propuesto

Añade una comprobación previa del header `Content-Length` antes de llamar `request.formData()` para rechazar cuerpos claramente mayores a 6 MB sin consumir CPU/memoria.

## Resumen

Subir archivos a R2 desde Workers combina `request.formData()`, validación estricta de tamaño y MIME, claves UUID generadas por servidor y streaming con `file.stream()`.

## Documentación oficial

- [Referencia R2Bucket.put()](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/#put)
