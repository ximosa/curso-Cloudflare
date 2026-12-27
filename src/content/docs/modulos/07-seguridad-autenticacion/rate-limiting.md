---
title: Rate limiting en Cloudflare Workers
description: Implementa limitación de peticiones en Cloudflare Workers usando el binding nativo de Rate Limiting y analiza alternativas con Durable Objects y WAF.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 8
level: Avanzado
duration: 13 min
---

## Objetivos de aprendizaje

- Proteger endpoints sensibles (`/api/auth/login`, `/api/contact`, APIs públicas) con rate limiting.
- Devolver respuestas `429 Too Many Requests` con la cabecera estándar `Retry-After`.
- Distinguir cuándo usar reglas WAF, el binding nativo de Rate Limiting o un Durable Object exacto.

## Explicación técnica

Sin rate limiting, un atacante puede lanzar miles de intentos de contraseña, agotar tu cuota de correos externos o disparar el consumo de filas leídas en D1.

## Conceptos fundamentales

Tres niveles de rate limiting en Cloudflare:
1. **WAF Rate Limiting Rules**: actúan antes de invocar al Worker (protección más barata y rápida).
2. **Workers Rate Limiting Binding** (`unsafe`/`ratelimits` según versión): contadores rápidos en el PoP local del Worker para limitar por IP o `userId`.
3. **Durable Objects**: contador global con consistencia fuerte si necesitas una cuota estricta exacta por plan o API key.

## Ejemplo de código

Ejemplo de rate limiter estricto con ventana fija usando un **Durable Object** con SQLite:

```ts title="src/rate-limiter-do.ts"
import { DurableObject } from 'cloudflare:workers';

export class RateLimiterDO extends DurableObject {
	constructor(ctx: DurableObjectState, env: unknown) {
		super(ctx, env);
		this.ctx.storage.sql.exec(
			`CREATE TABLE IF NOT EXISTS windows (
				bucket INTEGER PRIMARY KEY,
				count INTEGER NOT NULL
			)`
		);
	}

	async consume(limit: number, windowSeconds: number): Promise<{ allowed: boolean; retryAfter: number }> {
		const nowSec = Math.floor(Date.now() / 1000);
		const bucket = Math.floor(nowSec / windowSeconds);

		this.ctx.storage.sql.exec('DELETE FROM windows WHERE bucket < ?', bucket);
		this.ctx.storage.sql.exec(
			`INSERT INTO windows (bucket, count) VALUES (?, 1)
			 ON CONFLICT (bucket) DO UPDATE SET count = count + 1`,
			bucket
		);

		const row = this.ctx.storage.sql
			.exec<{ count: number }>('SELECT count FROM windows WHERE bucket = ?', bucket)
			.one();

		const retryAfter = windowSeconds - (nowSec % windowSeconds);
		return {
			allowed: row.count <= limit,
			retryAfter,
		};
	}
}
```

Uso desde el handler HTTP:

```ts title="src/lib/limit.ts"
import type { RateLimiterDO } from '../rate-limiter-do';

export async function enforceRateLimit(
	ns: DurableObjectNamespace<RateLimiterDO>,
	key: string,
	limit = 10,
	windowSeconds = 60
): Promise<Response | null> {
	const stub = ns.get(ns.idFromName(key));
	const result = await stub.consume(limit, windowSeconds);

	if (!result.allowed) {
		return Response.json(
			{ error: { code: 'RATE_LIMITED', message: 'Demasiadas peticiones. Espera un momento.' } },
			{
				status: 429,
				headers: { 'Retry-After': String(result.retryAfter) },
			}
		);
	}

	return null;
}
```

## Explicación del código

1. Particionamos el Durable Object por clave (`login:${ip}`, `contact:${ip}` o `api:${userId}`), asegurando escalado horizontal.
2. Cuando se excede el límite, devuelve `429 Too Many Requests` y `Retry-After` en segundos.

## Aplicación práctica

Aplica límites más estrictos a rutas de alto impacto (`POST /api/auth/login`: 10/min por IP; `POST /api/contact`: 5/10 min por IP) y límites más holgados a lecturas normales.

## Errores habituales

- **Implementar rate limiting con Workers KV**: la consistencia eventual y el límite de escritura por clave rompen el conteo.

## Buenas prácticas

- Incluye siempre `CF-Connecting-IP` (o el `userId` autenticado) como clave, nunca `X-Forwarded-For` sin validar.
- Añade cabecera `Retry-After` en respuestas `429`.

## Ejercicio propuesto

Conecta `enforceRateLimit` a una ruta `POST /api/contact` con límite de 3 envíos por minuto por IP y pruébalo con un bucle `curl` de 5 peticiones para comprobar que la 4.ª y 5.ª reciben `429`.

## Resumen

El rate limiting protege tu seguridad y tu presupuesto. Usa WAF para tráfico masivo, el binding nativo para límites ligeros por nodo y Durable Objects cuando necesites precisión estricta.

## Documentación oficial

- [Rate Limiting API en Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Durable Objects en Cloudflare](https://developers.cloudflare.com/durable-objects/)
