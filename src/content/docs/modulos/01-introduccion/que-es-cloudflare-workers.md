---
title: Qué es Cloudflare Workers y para qué sirve
description: Descubre qué es Cloudflare Workers, cómo ejecuta código JavaScript y TypeScript sobre V8 Isolates y qué problemas resuelve en desarrollo web.
module: Introducción a Cloudflare Workers
moduleNumber: 1
moduleSlug: 01-introduccion
order: 1
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Comprender qué es Cloudflare Workers y qué papel ocupa en la arquitectura web moderna.
- Distinguir cómo ejecuta el código el motor **V8 Isolates** frente a una máquina virtual tradicional.
- Escribir y analizar la estructura mínima de un Worker compatible con el estándar actual (`ExportedHandler`).
- Identificar cuándo tiene sentido utilizar Workers para APIs, backends y middleware HTTP.

## Explicación técnica

Cloudflare Workers es una plataforma de ejecución serverless distribuida globalmente. Permite escribir código en JavaScript, TypeScript, Python o WebAssembly y ejecutarlo en cientos de ubicaciones de la red de Cloudflare, cerca del usuario que realiza la petición HTTP.

En lugar de arrancar un contenedor Linux o una máquina virtual completa por cada despliegue, Workers utiliza **V8 Isolates**: entornos de ejecución ligeros e independientes dentro del mismo motor JavaScript que impulsa Chrome y Node.js. Gracias a ello, un Worker se inicia en pocos milisegundos, no requiere administrar servidores, parches ni escalado manual, y se adapta automáticamente a picos de tráfico.

## Conceptos fundamentales

- **Edge runtime (`workerd`)**: entorno de ejecución de código abierto creado por Cloudflare que implementa APIs estándar de la web (`fetch`, `Request`, `Response`, `Headers`, `crypto`, `URL`).
- **Isolate**: contexto aislado de memoria donde corre tu aplicación sin interferir con otros usuarios de la plataforma.
- **Handler `fetch`**: punto de entrada obligatorio para responder a peticiones HTTP entrantes.
- **Bindings**: conexiones declarativas a recursos como KV, D1, R2, Durable Objects o secretos, inyectadas a través del parámetro `env`.

## Ejemplo de código

Este es el esqueleto mínimo vigente de un Worker en TypeScript:

```ts title="src/index.ts"
export interface Env {
	APP_NAME?: string;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);
		const appName = env.APP_NAME ?? 'Mi primer Worker';

		// Respuesta JSON estructurada con API estándar
		return Response.json({
			servicio: appName,
			ruta: url.pathname,
			metodo: request.method,
			region: request.cf?.colo ?? 'LOCAL',
		});
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `export interface Env`: describe las variables de entorno y bindings disponibles en el Worker para obtener autocompletado y seguridad de tipos en TypeScript.
2. `export default { async fetch(request, env, ctx) }`: utiliza el formato moderno **ES Module** (no el formato obsoleto `addEventListener('fetch')`).
3. `request`: objeto estándar `Request` con URL, método, cabeceras y cuerpo HTTP. Además incluye `request.cf` con metadatos de red en producción.
4. `ctx`: contexto de ejecución (`ExecutionContext`), útil para tareas en segundo plano con `ctx.waitUntil()`.
5. `Response.json(...)`: método estándar que serializa el objeto a JSON y asigna automáticamente `Content-Type: application/json`.
6. `satisfies ExportedHandler<Env>`: valida la firma del objeto exportado en tiempo de compilación sin ensanchar el tipo.

## Aplicación práctica

Con este mismo patrón puedes crear desde un endpoint de estado (`/health`) hasta una API REST completa conectada a D1, un proxy autenticado para ocultar claves de terceros o un servicio que transforma cabeceras HTTP antes de llegar a un frontend.

## Errores habituales

- **Usar la sintaxis legacy Service Worker**: evitar `addEventListener('fetch', ...)` en proyectos nuevos; emplea siempre ES Modules (`export default { fetch }`).
- **Guardar estado en variables globales mutables**: aunque un isolate puede reutilizarse entre peticiones, nunca asumas que las variables globales persisten entre solicitudes o regiones.
- **Asumir acceso al sistema de archivos**: en Workers no existe un disco persistente local (`/tmp`, `fs.writeFileSync`). Los archivos van en R2 o en los *static assets* del despliegue.

## Buenas prácticas

- Escribe siempre los Workers en TypeScript con `satisfies ExportedHandler<Env>`.
- Mantén el handler `fetch` pequeño y delega la lógica a módulos separados.
- Usa `Response.json()` en lugar de construir manualmente `JSON.stringify` y cabeceras repetitivas.

## Ejercicio propuesto

Amplía el ejemplo anterior para que:
1. Si `url.pathname === '/health'`, devuelva `{ status: 'ok' }` con código `200`.
2. Si la ruta es cualquier otra, devuelva `{ error: 'Ruta no encontrada' }` con código `404`.
3. Añade la cabecera `X-Powered-By: Cloudflare-Workers` a ambas respuestas.

## Resumen

Cloudflare Workers ejecuta código estándar web en el borde de la red mediante V8 Isolates. Tu punto de entrada es un módulo ES con una función `fetch(request, env, ctx)` que recibe un `Request` y devuelve un `Response`, sin gestionar servidores ni escalado manual.

## Documentación oficial

- [Introducción a Cloudflare Workers](https://developers.cloudflare.com/workers/)
- [Cómo funcionan los Workers (V8 Isolates)](https://developers.cloudflare.com/workers/reference/how-workers-works/)
- [Formato ES Module y handler fetch](https://developers.cloudflare.com/workers/runtime-apis/handlers/fetch/)
