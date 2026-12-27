---
title: Cómo funciona el entorno de ejecución de Workers
description: Profundiza en el motor workerd, el ciclo de vida de un isolate, el contexto global y ExecutionContext.waitUntil en Cloudflare Workers.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 1
level: Inicial
duration: 13 min
---

## Objetivos de aprendizaje

- Entender el ciclo de vida de una petición dentro de `workerd`.
- Diferenciar código en ámbito global (*top-level*) del código ejecutado dentro de `fetch`.
- Utilizar `ctx.waitUntil()` para tareas secundarias no bloqueantes.

## Explicación técnica

El runtime de Cloudflare Workers (**workerd**) ejecuta tu código dentro de **V8 Isolates** siguiendo los estándares de la **Web Standards API**. A diferencia de un servidor tradicional que conserva un proceso activo indefinidamente, un isolate puede atender miles de peticiones o ser reciclado por la plataforma en cualquier momento.

Además, Workers prohíbe operaciones de I/O asíncronas (`fetch()`, consultas D1, `crypto.getRandomValues()`) en el ámbito global fuera de un handler (`fetch`, `scheduled`, `queue`), porque los isolates no pertenecen a ninguna petición específica al arrancar.

## Conceptos fundamentales

- **Ámbito global**: ideal únicamente para constantes inmutables, expresiones regulares compiladas o esquemas de validación.
- **Ámbito de petición**: aquí vive toda la lógica que lee `request`, `env` o ejecuta operaciones asíncronas.
- **`ctx.waitUntil(promise)`**: extiende la vida del isolate después de enviar la respuesta HTTP para terminar tareas secundarias (enviar un log remoto, actualizar caché o notificar un webhook).

## Ejemplo de código

```ts title="src/index.ts"
// Seguro en ámbito global: constante inmutable y regex precompilada
const ALLOWED_PATH = /^\/api\/v1\/items\/[a-z0-9-]+$/;

export interface Env {
	CACHE_LOG_URL?: string;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		if (!ALLOWED_PATH.test(url.pathname)) {
			return Response.json({ error: 'Ruta inválida' }, { status: 404 });
		}

		// Tarea en segundo plano que no retrasa la respuesta al cliente
		if (env.CACHE_LOG_URL) {
			ctx.waitUntil(
				fetch(env.CACHE_LOG_URL, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ path: url.pathname, at: Date.now() }),
				}).catch((err) => console.error('Error registrando evento:', err))
			);
		}

		return Response.json({ ok: true, path: url.pathname });
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `ALLOWED_PATH`: precompilar la regex fuera de `fetch` evita recrearla en cada invocación.
2. `ctx.waitUntil(...)`: el cliente recibe la respuesta JSON inmediatamente mientras el Worker completa el `POST` de analítica en segundo plano.
3. `.catch(...)`: evita rechazos de promesa no controlados dentro de `waitUntil`.

## Aplicación práctica

Usa `ctx.waitUntil()` para poblar la caché (`caches.default.put`), registrar auditoría o enviar eventos de telemetría sin añadir latencia al usuario final.

## Errores habituales

- **Ejecutar `fetch()` o `Date.now()` para lógica de negocio en ámbito global**: `Date.now()` fuera de un handler queda congelado y el I/O global falla en tiempo de ejecución.
- **Lanzar una promesa en segundo plano sin `ctx.waitUntil()`**: en cuanto devuelves `Response`, el runtime puede cancelar la tarea pendiente.

## Buenas prácticas

- Trata cada invocación de `fetch()` como si fuera completamente sin estado (*stateless*).
- Captura siempre los errores de las promesas pasadas a `ctx.waitUntil()`.

## Ejercicio propuesto

Modifica el ejemplo anterior para que registre con `ctx.waitUntil` el tiempo de respuesta en consola (`console.log`) después de construir la respuesta JSON, sin retrasar el retorno.

## Resumen

`workerd` ejecuta tu código en V8 Isolates sin estado entre peticiones. Mantén constantes inmutables en ámbito global, ejecuta I/O solo dentro de handlers y usa `ctx.waitUntil()` para trabajo secundario tras responder.

## Documentación oficial

- [Contexto de ejecución y waitUntil](https://developers.cloudflare.com/workers/runtime-apis/context/)
- [Cómo funcionan los Workers](https://developers.cloudflare.com/workers/reference/how-workers-works/)
