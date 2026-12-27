---
title: Descargar archivos desde R2
description: Sirve archivos almacenados en Cloudflare R2 con streaming eficiente, ETag, validación condicional 304, soporte de Range y Content-Disposition seguro.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 5
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Descargar y servir objetos R2 mediante `bucket.get(key)`.
- Respetar cabeceras condicionales (`If-None-Match` → `304 Not Modified`) para ahorrar operaciones y ancho de banda.
- Soportar descargas forzadas (`attachment`) y previsualización inline segura.

## Explicación técnica

Cuando tu Worker actúa como puerta de entrada a R2, puede verificar permisos, entregar el stream directamente al navegador y responder `304 Not Modified` si el cliente ya tiene la misma versión cacheada.

## Ejemplo de código

```ts title="src/routes/download.ts"
export async function handleDownload(
	request: Request,
	bucket: R2Bucket,
	key: string,
	asAttachment = false
): Promise<Response> {
	const object = await bucket.get(key, {
		onlyIf: request.headers,
	});

	if (!object) {
		return Response.json({ error: 'Archivo no encontrado' }, { status: 404 });
	}

	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set('ETag', object.httpEtag);
	headers.set('X-Content-Type-Options', 'nosniff');

	if (asAttachment) {
		const safeName = (object.customMetadata?.originalName ?? 'archivo')
			.replace(/["\r\n]/g, '');
		headers.set('Content-Disposition', `attachment; filename="${safeName}"`);
	}

	// Si el cliente cumple If-None-Match, object no trae body
	if (!('body' in object) || object.body === null) {
		return new Response(null, { status: 304, headers });
	}

	return new Response(object.body, { headers });
}
```

## Explicación del código

1. `onlyIf: request.headers`: permite a R2 evaluar `If-None-Match` / `If-Modified-Since` nativamente.
2. Si el archivo no cambió, se devuelve `304` sin cuerpo, reduciendo tiempo y transferencia.
3. `X-Content-Type-Options: nosniff`: evita que el navegador interprete un archivo arbitrario como script HTML ejecutable.

## Aplicación práctica

Para documentos PDF o archivos de usuario, usa `?download=1` para activar `Content-Disposition: attachment`.

## Errores habituales

- **No sanitizar el `filename` en `Content-Disposition`**: comillas o saltos de línea permiten inyección de cabeceras.
- **Servir archivos HTML/SVG subidos por usuarios en el mismo dominio principal con `Content-Disposition: inline`**: puede habilitar XSS almacenado.

## Buenas prácticas

- Sirve archivos de usuario bajo un subdominio separado sin cookies de sesión o con `Content-Disposition: attachment` para formatos activos.
- Incluye siempre `ETag` y `Cache-Control`.

## Ejercicio propuesto

Añade soporte para peticiones `HEAD` usando `bucket.head(key)` devolviendo las cabeceras (`Content-Length`, `Content-Type`, `ETag`) con cuerpo `null` para no descargar el stream.

## Resumen

Servir objetos R2 con `onlyIf`, `ETag`, `writeHttpMetadata`, `nosniff` y streaming directo proporciona descargas rápidas, cacheables y seguras.

## Documentación oficial

- [Referencia R2Bucket.get()](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/#get)
