---
title: Diferencias entre Cloudflare Workers y Node.js
description: Compara las diferencias clave entre el runtime de Workers y Node.js tradicional, y cómo habilitar compatibilidad parcial con nodejs_compat.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 2
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Identificar qué módulos y patrones de Node.js no existen de forma nativa en Workers.
- Activar y utilizar `nodejs_compat` únicamente cuando sea necesario.
- Elegir APIs estándar web frente a alternativas exclusivas de Node.js.

## Explicación técnica

V8 ejecuta el lenguaje JavaScript en ambos entornos, pero las APIs alrededor del motor son distintas. **Node.js** nació para interactuar con el sistema operativo local (archivos, procesos, sockets TCP); **Cloudflare Workers** nació sobre estándares del navegador/web (HTTP, `fetch`, `Streams`, `Web Crypto`).

## Conceptos fundamentales

| Capacidad | Node.js tradicional | Cloudflare Workers |
| :-- | :-- | :-- |
| **Sistema de archivos (`node:fs`)** | Acceso completo al disco | No disponible (usar R2 / Static Assets) |
| **Procesos hijos (`child_process`)** | Sí | No |
| **Variables de entorno** | `process.env` | Parámetro `env` (o `cloudflare:workers`) |
| **Criptografía** | `node:crypto` | `crypto.subtle` (Web Crypto API) y `node:crypto` con flag |
| **Peticiones HTTP** | `http.createServer` / `fetch` | Handler `fetch(request, env, ctx)` |
| **Binarios nativos (`.node`)** | Sí | No (usar JavaScript o WebAssembly) |

## Ejemplo de código

Comparación entre un código dependiente de Node.js y su versión nativa recomendada en Workers:

```ts title="src/index.ts"
// En lugar de require('crypto').createHash('sha256')...
// Usamos la API estándar Web Crypto (cero dependencias, ultra rápida)
async function sha256Hex(input: string): Promise<string> {
	const data = new TextEncoder().encode(input);
	const digest = await crypto.subtle.digest('SHA-256', data);
	return Array.from(new Uint8Array(digest))
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		const text = url.searchParams.get('texto') ?? 'cloudflare';
		const hash = await sha256Hex(text);

		return Response.json({ text, sha256: hash });
	},
} satisfies ExportedHandler;
```

Si una librería externa requiere módulos compatibles de Node.js (como `node:buffer` o `node:events`), activa el flag en `wrangler.jsonc`:

```jsonc title="wrangler.jsonc"
{
	"compatibility_date": "2026-12-25",
	"compatibility_flags": ["nodejs_compat"]
}
```

## Explicación del código

1. `TextEncoder` y `crypto.subtle.digest`: forman parte de las APIs estándar del runtime sin activar flags adicionales.
2. `nodejs_compat`: habilita APIs integradas compatibles de Node.js implementadas directamente en `workerd` (sin polyfills pesados en tu bundle).

## Aplicación práctica

Antes de instalar un paquete npm en un proyecto Workers, comprueba si depende de `fs`, `child_process`, `net` o binarios nativos. Prioriza paquetes marcados como *edge-ready* o basados en Web Standards (ej. `zod`, `hono`, `itty-router`, `jose`).

## Errores habituales

- **Leer `process.env.API_KEY` sin haber configurado el flag o pensando que siempre funciona como en Express**: en Workers pasa siempre `env` desde `fetch(request, env, ctx)`.
- **Usar `bcrypt` nativo compilado en C++**: falla en Workers; utiliza `crypto.subtle.deriveBits` (PBKDF2) o implementaciones JS/Wasm seguras.

## Buenas prácticas

- Prefiere APIs estándar web (`fetch`, `URL`, `Headers`, `crypto.subtle`, `ReadableStream`) antes que equivalentes de Node.js.
- Mantén `nodejs_compat` activado solo si usas dependencias que realmente lo requieren.

## Ejercicio propuesto

Reescribe una función que normalmente harías con `Buffer.from(str).toString('base64')` usando exclusivamente `TextEncoder` y `btoa()` estándar de la web.

## Resumen

Workers no es Node.js: se basa en estándares web. Usa `env` en lugar de `process.env`, R2 en lugar de `fs` y `Web Crypto` en lugar de módulos nativos. Cuando una librería lo exige, `nodejs_compat` cubre las utilidades compatibles de Node.

## Documentación oficial

- [Compatibilidad con Node.js en Workers](https://developers.cloudflare.com/workers/runtime-apis/nodejs/)
- [Web Crypto API en Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
