---
title: Fetch API y solicitudes HTTP
description: Domina el uso de fetch() en Cloudflare Workers para consumir APIs externas, controlar timeouts, enviar JSON y gestionar errores de red.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 4
level: Inicial
duration: 14 min
---

## Objetivos de aprendizaje

- Realizar peticiones HTTP salientes (`GET`, `POST`, etc.) con `fetch()` en Workers.
- Distinguir errores de red de respuestas HTTP `4xx` / `5xx`.
- Configurar timeouts con `AbortSignal.timeout()` y caché opcional de Cloudflare (`cf`).

## Explicación técnica

`fetch()` es la base tanto de entrada como de salida en Workers: tu Worker **responde** a un `fetch` y utiliza `fetch()` para comunicarse con otros servicios web (APIs REST, proveedores de correo, pasarelas de pago o webhooks).

Un detalle crucial: `fetch()` **no lanza excepción** ante un código `404` o `500`; solo rechaza la promesa si ocurre un error de red, DNS o cancelación por timeout.

## Conceptos fundamentales

- **`response.ok`**: booleano `true` solo cuando el estado está entre `200` y `299`.
- **Timeout explícito**: evita esperar indefinidamente a un servicio externo degradado.
- **Propiedad `cf` en `fetch`**: permite indicar caché en el borde de Cloudflare (`cacheTtl`) para peticiones `GET` salientes.

## Ejemplo de código

```ts title="src/lib/http-client.ts"
export async function fetchJson<T>(
	url: string,
	options: RequestInit = {},
	timeoutMs = 5000
): Promise<T> {
	const response = await fetch(url, {
		...options,
		headers: {
			Accept: 'application/json',
			...(options.body ? { 'Content-Type': 'application/json' } : {}),
			...options.headers,
		},
		signal: AbortSignal.timeout(timeoutMs),
	});

	if (!response.ok) {
		throw new Error(`HTTP_${response.status}`);
	}

	return (await response.json()) as T;
}
```

Uso en el Worker:

```ts title="src/index.ts"
import { fetchJson } from './lib/http-client';

interface Todo {
	id: number;
	title: string;
	completed: boolean;
}

export default {
	async fetch(): Promise<Response> {
		try {
			const todo = await fetchJson<Todo>(
				'https://jsonplaceholder.typicode.com/todos/1'
			);
			return Response.json({ todo });
		} catch (error) {
			console.error('Error al consultar API externa:', error);
			return Response.json(
				{ error: 'Servicio externo no disponible temporalmente' },
				{ status: 502 }
			);
		}
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `AbortSignal.timeout(timeoutMs)`: aborta automáticamente si el servidor externo tarda más de 5 segundos.
2. `if (!response.ok)`: convierte respuestas `4xx`/`5xx` en errores controlados en lugar de intentar parsear HTML de error como JSON.
3. Devolver `502 Bad Gateway` informa correctamente al cliente de que falló un servicio upstream.

## Aplicación práctica

Crea siempre un wrapper como `fetchJson` cuando tu Worker integre APIs externas (Resend, Stripe, GitHub, etc.) para centralizar timeouts, cabeceras `User-Agent`/`Accept` y manejo de fallos.

## Errores habituales

- **No comprobar `response.ok` antes de llamar `await response.json()`**: produce excepciones `SyntaxError` difíciles de rastrear cuando el origen devuelve una página HTML de error.
- **No respetar el límite de subrequests**: evita hacer llamadas `fetch()` dentro de un bucle `for` de cientos de elementos.

## Buenas prácticas

- Añade `AbortSignal.timeout()` en todas las llamadas externas.
- Paraleliza peticiones independientes con `Promise.all()`.
- Reenvía una cabecera `User-Agent` identificativa en integraciones con APIs públicas.

## Ejercicio propuesto

Amplía `fetchJson` para aceptar una opción opcional `cacheTtlSeconds?: number` y pasársela en la propiedad `cf: { cacheTtl: cacheTtlSeconds, cacheEverything: true }` únicamente en peticiones `GET`.

## Resumen

`fetch()` en Workers sigue el estándar web y añade opciones útiles como `cf` para caché. Verifica siempre `response.ok`, define timeouts con `AbortSignal.timeout()` y devuelve códigos HTTP de pasarela (`502`/`504`) cuando un servicio externo falle.

## Documentación oficial

- [Fetch API en Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/fetch/)
- [Opciones de caché en fetch (RequestInitCfProperties)](https://developers.cloudflare.com/workers/runtime-apis/request/#the-cf-property-requestinitcfproperties)
