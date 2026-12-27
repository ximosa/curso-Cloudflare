---
title: Request y Response
description: Aprende a leer cuerpos HTTP de forma segura (JSON, texto, FormData, ArrayBuffer) y a construir respuestas inmutables, redirecciones y streams con Request y Response.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 5
level: Inicial
duration: 14 min
---

## Objetivos de aprendizaje

- Leer parámetros y cuerpos de un objeto `Request` sin errores de consumo múltiple.
- Construir respuestas JSON, HTML, texto plano, redirecciones y `204 No Content`.
- Clonar un `Response` cuando necesites modificar sus cabeceras.

## Explicación técnica

Tanto `Request` como `Response` son objetos estándar cuyos cuerpos son **streams de un solo uso**. Una vez llamas `await request.json()`, no puedes volver a llamar `await request.text()` sobre el mismo objeto sin haber hecho `request.clone()` antes.

Además, las respuestas devueltas por `fetch()` o `caches.default.match()` tienen **cabeceras inmutables**. Para añadir o cambiar una cabecera debes crear un nuevo `new Response(response.body, response)`.

## Conceptos fundamentales

Métodos de lectura de `Request`:
- `request.json()` — cuerpo JSON.
- `request.text()` — texto plano o HTML.
- `request.formData()` — formularios `application/x-www-form-urlencoded` o `multipart/form-data`.
- `request.arrayBuffer()` — datos binarios pequeños.

Helpers de construcción de `Response`:
- `Response.json(data, init)` — respuesta JSON con `Content-Type` automático.
- `Response.redirect(url, status)` — redirección `302`/`301`.
- `new Response(null, { status: 204 })` — éxito sin cuerpo.

## Ejemplo de código

```ts title="src/index.ts"
export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		// Redirección permanente SEO
		if (url.pathname === '/docs-antiguos') {
			return Response.redirect(new URL('/temario/', url.origin).toString(), 301);
		}

		// Lectura segura de cuerpo JSON en POST
		if (request.method === 'POST' && url.pathname === '/echo') {
			const contentType = request.headers.get('Content-Type') ?? '';
			if (!contentType.includes('application/json')) {
				return Response.json(
					{ error: 'Se esperaba Content-Type: application/json' },
					{ status: 415 }
				);
			}

			let payload: unknown;
			try {
				payload = await request.json();
			} catch {
				return Response.json({ error: 'JSON malformado' }, { status: 400 });
			}

			return Response.json({ recibido: payload }, { status: 201 });
		}

		// Clonar respuesta externa para añadir cabecera personalizada
		if (url.pathname === '/proxy-ejemplo') {
			const res = await fetch('https://example.com');
			const mutable = new Response(res.body, res);
			mutable.headers.set('X-Proxy-Source', 'cloudflare-worker');
			return mutable;
		}

		return new Response('Página no encontrada', { status: 404 });
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `request.headers.get('Content-Type')`: valida el tipo de contenido antes de parsear para devolver `415 Unsupported Media Type` si corresponde.
2. Bloque `try/catch` alrededor de `request.json()`: convierte cuerpos vacíos o corruptos en `400 Bad Request` en vez de `500`/`1101`.
3. `new Response(res.body, res)`: copia estado y cabeceras en un nuevo objeto editable para poder usar `.headers.set(...)`.

## Aplicación práctica

Este patrón se reutiliza constantemente al construir middleware (por ejemplo, añadir cabeceras de seguridad o CORS a cualquier respuesta generada por un router o proxy).

## Errores habituales

- **Intentar hacer `res.headers.set(...)` directamente sobre una respuesta de `fetch()`**: lanza `TypeError: Can't modify immutable headers`.
- **Leer `request.json()` dos veces**: lanza `Body has already been used`.
- **Enviar un cuerpo dentro de una respuesta `204` o `304`**: HTTP prohíbe cuerpo en esos códigos y el runtime lanzará excepción.

## Buenas prácticas

- Comprueba siempre que el cuerpo JSON es válido con `try/catch`.
- Usa `204 No Content` con `body: null` para respuestas `DELETE` o `OPTIONS`.
- Respeta la inmutabilidad construyendo nuevas instancias `Response` al transformar respuestas.

## Ejercicio propuesto

Crea un endpoint `POST /contacto` que acepte `multipart/form-data` o `application/x-www-form-urlencoded` usando `await request.formData()`, extraiga `nombre` y `email`, y devuelva `400` si falta alguno o `200` con un JSON de confirmación.

## Resumen

En Workers dominas HTTP trabajando directamente con `Request` y `Response`. Valida el `Content-Type`, protege el parseo de cuerpos con `try/catch`, recuerda que los streams solo se leen una vez y clona con `new Response(res.body, res)` para editar cabeceras.

## Documentación oficial

- [Request API en Workers](https://developers.cloudflare.com/workers/runtime-apis/request/)
- [Response API en Workers](https://developers.cloudflare.com/workers/runtime-apis/response/)
