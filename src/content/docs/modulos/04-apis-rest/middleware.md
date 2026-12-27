---
title: Middleware en Cloudflare Workers
description: Crea funciones middleware componibles para logging, CORS, autenticación, cabeceras de seguridad y medición de tiempos en tu API REST.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 9
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Comprender cómo funciona el patrón middleware sin depender de Express.
- Escribir middlewares reutilizables de logging, cabeceras de seguridad y control de acceso.
- Componer una cadena de ejecución predecible en el punto de entrada del Worker.

## Explicación técnica

En Cloudflare Workers un middleware es simplemente una función que envuelve a otra función `handler(request, env, ctx)` para ejecutar lógica **antes** de la ruta (autenticación, CORS preflight, validación) y/o **después** de la ruta (añadir cabeceras, medir duración, registrar logs).

## Conceptos fundamentales

- **Cortocircuito (*short-circuit*)**: un middleware puede devolver una `Response` directamente (por ejemplo `401` o `204 OPTIONS`) sin invocar al handler final.
- **Inmutabilidad**: al modificar cabeceras en la respuesta devuelta, crea siempre `new Response(res.body, res)`.

## Ejemplo de código

```ts title="src/lib/middleware.ts"
export type Handler<Env = unknown> = (
	request: Request,
	env: Env,
	ctx: ExecutionContext
) => Promise<Response> | Response;

export type Middleware<Env = unknown> = (next: Handler<Env>) => Handler<Env>;

export function compose<Env>(
	handler: Handler<Env>,
	...middlewares: Middleware<Env>[]
): Handler<Env> {
	return middlewares.reduceRight((acc, mw) => mw(acc), handler);
}

export const withLogging: Middleware = (next) => async (request, env, ctx) => {
	const startedAt = performance.now();
	const requestId = crypto.randomUUID();
	const response = await next(request, env, ctx);
	const durationMs = (performance.now() - startedAt).toFixed(2);

	console.log(
		JSON.stringify({
			requestId,
			method: request.method,
			path: new URL(request.url).pathname,
			status: response.status,
			durationMs,
		})
	);

	const out = new Response(response.body, response);
	out.headers.set('X-Request-Id', requestId);
	out.headers.set('Server-Timing', `api;dur=${durationMs}`);
	return out;
};

export const withSecurityHeaders: Middleware = (next) => async (request, env, ctx) => {
	const response = await next(request, env, ctx);
	const out = new Response(response.body, response);
	out.headers.set('X-Content-Type-Options', 'nosniff');
	out.headers.set('X-Frame-Options', 'DENY');
	out.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return out;
};
```

Uso en `src/index.ts`:

```ts title="src/index.ts"
import { compose, withLogging, withSecurityHeaders } from './lib/middleware';

const baseHandler = async (request: Request): Promise<Response> => {
	return Response.json({ ok: true, path: new URL(request.url).pathname });
};

const app = compose(baseHandler, withLogging, withSecurityHeaders);

export default {
	fetch: (request, env, ctx) => app(request, env, ctx),
} satisfies ExportedHandler;
```

## Explicación del código

1. `compose(...)`: encadena middlewares de izquierda a derecha usando `reduceRight`.
2. `withLogging`: mide la duración real, genera `X-Request-Id` y escribe un log JSON estructurado tras obtener la respuesta.
3. `withSecurityHeaders`: asegura cabeceras de protección en todas las rutas, incluidas las de error.

## Aplicación práctica

Este mismo patrón sirve para `withCors`, `withAuth`, `withErrorHandling` o `withRateLimit` sin instalar ninguna dependencia externa.

## Errores habituales

- **No envolver `withLogging` fuera de `withErrorHandling`**: si un error no capturado lanza excepción antes de volver, no se añadirá `X-Request-Id`.
- **Intentar mutar `response.headers` sin clonar**: fallará con cabeceras inmutables en respuestas de `fetch()`.

## Buenas prácticas

- Pon `withErrorHandling` en el nivel más externo para capturar excepciones de cualquier otro middleware o ruta.
- Mantén cada middleware enfocado en una única preocupación.

## Ejercicio propuesto

Implementa un middleware `withJsonContentType` que rechace con `415` cualquier petición `POST`, `PUT` o `PATCH` cuya cabecera `Content-Type` no incluya `application/json`, excluyendo las rutas de subida de archivos.

## Resumen

El patrón middleware funcional con `compose()` te permite reutilizar logging, seguridad, CORS, errores y autenticación de manera limpia y sin dependencias pesadas.

## Documentación oficial

- [Buenas prácticas de Workers](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
