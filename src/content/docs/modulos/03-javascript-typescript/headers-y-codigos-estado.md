---
title: Headers y códigos de estado HTTP
description: Utiliza la clase Headers de forma correcta y aplica los códigos de estado HTTP precisos en tus APIs y aplicaciones web en Cloudflare Workers.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 6
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Manipular cabeceras de petición y respuesta con la API estándar `Headers`.
- Seleccionar códigos de estado HTTP semánticos para cada resultado.
- Añadir cabeceras básicas de caché y seguridad desde el Worker.

## Explicación técnica

Las cabeceras HTTP transportan metadatos esenciales: tipo de contenido, caché, autorización, origen CORS y políticas de seguridad. La clase `Headers` es insensible a mayúsculas/minúsculas (`Content-Type` y `content-type` son equivalentes).

## Conceptos fundamentales

Códigos HTTP que usarás habitualmente:

| Código | Significado | Cuándo usarlo |
| :-- | :-- | :-- |
| `200 OK` | Éxito | Lectura `GET` o actualización correcta |
| `201 Created` | Creado | Alta correcta mediante `POST` |
| `204 No Content` | Sin cuerpo | `DELETE` o preflight `OPTIONS` |
| `301` / `302` | Redirección | Cambio permanente / temporal de URL |
| `400 Bad Request` | Entrada inválida | JSON roto o campos obligatorios faltantes |
| `401 Unauthorized` | Sin autenticar | Falta token/sesión o es inválido |
| `403 Forbidden` | Sin permiso | Autenticado, pero sin rol/acceso al recurso |
| `404 Not Found` | No encontrado | Ruta o recurso inexistente |
| `405 Method Not Allowed` | Método no permitido | Ruta existe, pero no admite ese verbo HTTP |
| `409 Conflict` | Conflicto | Email duplicado o estado incompatible |
| `415 Unsupported Media Type` | Formato inválido | Se envió texto en lugar de JSON |
| `429 Too Many Requests` | Demasiadas peticiones | Rate limit alcanzado |
| `500` / `502` | Error servidor / upstream | Fallo interno / fallo en API externa |

## Ejemplo de código

```ts title="src/lib/security-headers.ts"
export function withSecurityHeaders(response: Response): Response {
	const next = new Response(response.body, response);
	next.headers.set('X-Content-Type-Options', 'nosniff');
	next.headers.set('X-Frame-Options', 'DENY');
	next.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return next;
}
```

Uso en un Worker con `405 Method Not Allowed` y cabecera `Allow`:

```ts title="src/index.ts"
import { withSecurityHeaders } from './lib/security-headers';

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/api/status') {
			if (request.method !== 'GET') {
				return withSecurityHeaders(
					Response.json(
						{ error: 'Método no permitido' },
						{ status: 405, headers: { Allow: 'GET' } }
					)
				);
			}
			return withSecurityHeaders(
				Response.json(
					{ ok: true },
					{ headers: { 'Cache-Control': 'no-store' } }
				)
			);
		}

		return withSecurityHeaders(
			Response.json({ error: 'No encontrado' }, { status: 404 })
		);
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `withSecurityHeaders`: envuelve cualquier `Response` sin mutar el original, añadiendo protecciones estándar contra MIME sniffing, clickjacking y fuga de referrer.
2. `405` + `Allow: GET`: informa exactamente qué métodos admite el endpoint según el estándar RFC 9110.
3. `Cache-Control: no-store`: impide cachear respuestas dinámicas privadas o de estado en tiempo real.

## Aplicación práctica

Aplica `withSecurityHeaders` una sola vez en la salida de tu `fetch` principal para cubrir todos los endpoints de la API de manera uniforme.

## Errores habituales

- **Devolver `200 OK` con `{ ok: false, error: "..." }`**: rompe el manejo estándar de errores en navegadores, cachés y clientes HTTP.
- **Confundir `401` (no autenticado) con `403` (sin permiso)**.

## Buenas prácticas

- Usa `headers.set()` cuando quieras reemplazar un valor y `headers.append()` cuando puedan existir varios (como `Set-Cookie`).
- Define siempre `Cache-Control` explícitamente en endpoints críticos.

## Ejercicio propuesto

Implementa un helper `applyCache(response, seconds)` que devuelva la respuesta con `Cache-Control: public, max-age=<seconds>` si `seconds > 0` o `no-store` si `seconds === 0`.

## Resumen

La API `Headers` junto con códigos de estado HTTP semánticos (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `405`, `429`, `500`) convierte tu Worker en una API predecible, cacheable y fácil de integrar.

## Documentación oficial

- [Headers API en Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/headers/)
- [Cabeceras de respuesta HTTP (MDN)](https://developer.mozilla.org/es/docs/Web/HTTP/Headers)
