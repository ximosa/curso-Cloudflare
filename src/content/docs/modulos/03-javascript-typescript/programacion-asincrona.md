---
title: Programación asíncrona en Workers
description: Aplica async/await, Promise.all, Promise.allSettled y AbortController para construir Workers rápidos sin bloqueos ni fugas de promesas.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 9
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Combinar múltiples operaciones asíncronas (D1, KV, `fetch`) en paralelo de forma segura.
- Elegir entre `Promise.all` y `Promise.allSettled` según tolerancia a fallos.
- Evitar promesas huérfanas y cascadas secuenciales (*waterfalls*) innecesarias.

## Explicación técnica

En un Worker casi todo el trabajo relevante es asíncrono: consultar D1, leer KV, recuperar un objeto de R2 o llamar a una API externa. Ejecutar llamadas independientes de forma secuencial (`await A; await B; await C`) multiplica la latencia total sin necesidad.

## Conceptos fundamentales

- **`Promise.all([a, b])`**: ejecuta en paralelo y falla en cuanto cualquiera rechace. Ideal cuando todos los datos son obligatorios.
- **`Promise.allSettled([a, b])`**: espera a todas las promesas aunque una falle. Ideal para paneles o integraciones opcionales.
- **`ctx.waitUntil(promise)`**: permite que una promesa siga viva tras devolver el `Response`.

## Ejemplo de código

```ts title="src/index.ts"
export interface Env {
	DB: D1Database;
	CONFIG_KV: KVNamespace;
}

export default {
	async fetch(_request: Request, env: Env): Promise<Response> {
		// Ejecución concurrente en lugar de waterfall secuencial
		const [configRaw, statsResult] = await Promise.all([
			env.CONFIG_KV.get('site:settings', 'json'),
			env.DB.prepare('SELECT COUNT(*) AS total FROM users').first<{ total: number }>(),
		]);

		// Llamada externa opcional tolerante a fallos
		const [noticeResult] = await Promise.allSettled([
			fetch('https://example.com/status.json', {
				signal: AbortSignal.timeout(1500),
			}).then((r) => (r.ok ? r.json() : null)),
		]);

		return Response.json({
			config: configRaw ?? {},
			totalUsers: statsResult?.total ?? 0,
			externalNotice: noticeResult.status === 'fulfilled' ? noticeResult.value : null,
		});
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `Promise.all` consulta KV y D1 al mismo tiempo, reduciendo la latencia de respuesta al tiempo de la consulta más lenta.
2. `Promise.allSettled` evita que la caída de un aviso externo tumbe todo el endpoint principal.

## Aplicación práctica

En endpoints de dashboard o SSR en Astro, agrupa siempre las consultas independientes de D1/KV/R2 dentro de `Promise.all`.

## Errores habituales

- **Olvidar `await` delante de una escritura en D1 o KV**: el Worker termina antes de completar la operación y el dato no se guarda.
- **Usar `forEach(async () => ...)`**: `forEach` no espera a las promesas devueltas; usa `for...of` o `Promise.all(items.map(...))`.

## Buenas prácticas

- Prefiere `Promise.all` para I/O independiente y `for...of` solo cuando un paso dependa del anterior.
- Asegura que toda promesa lanzada tiene `await` o está envuelta en `ctx.waitUntil()`.

## Ejercicio propuesto

Reescribe un handler que llama primero a `env.DB.prepare(...).first()`, luego a `env.CONFIG_KV.get(...)` y luego a `fetch(...)` para que las tres llamadas se ejecuten en paralelo con `Promise.allSettled` y devuelvan un informe parcial incluso si el `fetch` falla.

## Resumen

La programación asíncrona bien aplicada elimina esperas secuenciales innecesarias. Usa `Promise.all` para operaciones obligatorias paralelas, `Promise.allSettled` para datos opcionales y `ctx.waitUntil` para tareas posteriores a la respuesta.

## Documentación oficial

- [Operaciones concurrentes y Promises en MDN](https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)
- [ExecutionContext.waitUntil en Workers](https://developers.cloudflare.com/workers/runtime-apis/context/#waituntil)
