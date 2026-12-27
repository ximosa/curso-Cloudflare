---
title: Introducción a Durable Objects
description: Comprende cómo funcionan los Durable Objects, la consistencia fuerte por actor, almacenamiento SQLite integrado y WebSockets en Cloudflare Workers.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 12
level: Avanzado
duration: 15 min
---

## Objetivos de aprendizaje

- Entender qué problema resuelven los **Durable Objects** que KV y D1 no cubren solos.
- Conocer cómo se direcciona una instancia única por identificador (`idFromName`).
- Escribir un Durable Object básico en TypeScript usando la clase `DurableObject` de `cloudflare:workers`.

## Explicación técnica

Un **Durable Object (DO)** combina un **objeto de computación con una sola instancia activa globalmente** y su propio almacenamiento persistente privado (clave-valor o SQLite). Todas las peticiones dirigidas a la misma clave (por ejemplo `sala:proyecto-42` o `usuario:ana`) llegan a la **misma instancia**, garantizando coordinación en memoria y consistencia fuerte sin bloqueos externos.

## Conceptos fundamentales

- **Instancia única direccionable**: `env.COUNTER.idFromName('global')` siempre resuelve al mismo objeto en la red.
- **RPC nativo**: los Workers pueden invocar métodos TypeScript directamente sobre el *stub* del Durable Object.
- **WebSockets con Hibernation API**: permite mantener miles de conexiones WebSocket por sala con coste mínimo cuando no hay mensajes.

## Ejemplo de código

Configuración actual en `wrangler.jsonc`:

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "do-counter",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"durable_objects": {
		"bindings": [
			{
				"name": "COUNTERS",
				"class_name": "Counter"
			}
		]
	},
	"migrations": [
		{
			"tag": "v1",
			"new_sqlite_classes": ["Counter"]
		}
	]
}
```

Implementación en TypeScript con SQLite integrado:

```ts title="src/index.ts"
import { DurableObject } from 'cloudflare:workers';

export interface Env {
	COUNTERS: DurableObjectNamespace<Counter>;
}

export class Counter extends DurableObject {
	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		this.ctx.storage.sql.exec(
			'CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id = 1), value INTEGER NOT NULL)'
		);
	}

	async increment(by = 1): Promise<number> {
		this.ctx.storage.sql.exec(
			`INSERT INTO state (id, value) VALUES (1, ?)
			 ON CONFLICT (id) DO UPDATE SET value = value + excluded.value`,
			by
		);
		const row = this.ctx.storage.sql
			.exec<{ value: number }>('SELECT value FROM state WHERE id = 1')
			.one();
		return row.value;
	}

	async getValue(): Promise<number> {
		const rows = this.ctx.storage.sql
			.exec<{ value: number }>('SELECT value FROM state WHERE id = 1')
			.toArray();
		return rows[0]?.value ?? 0;
	}
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		const name = url.searchParams.get('id') ?? 'global';
		const stub = env.COUNTERS.get(env.COUNTERS.idFromName(name));

		if (request.method === 'POST') {
			const value = await stub.increment(1);
			return Response.json({ id: name, value });
		}

		const value = await stub.getValue();
		return Response.json({ id: name, value });
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `extends DurableObject`: hereda del runtime `cloudflare:workers` para soportar métodos RPC directos (`stub.increment(1)`).
2. `new_sqlite_classes`: habilita el motor SQLite embebido dentro del Durable Object (el backend recomendado actualmente).
3. `idFromName(name)`: garantiza que todas las llamadas concurrentes para `?id=promo` se serializan de forma atómica sin perder ni un solo incremento.

## Aplicación práctica

Casos estrella de Durable Objects:
- Salas de chat, pizarras colaborativas o editores en tiempo real con WebSockets.
- Rate limiting estricto por IP o por API key.
- Reservas temporales de entradas o asientos sin doble venta.
- Agentes de estado por usuario o por sesión.

## Errores habituales

- **Concentrar millones de usuarios en un único Durable Object global**: un DO es de un solo hilo lógico; particiona siempre por entidad (`userId`, `roomId`, `tenantId`).

## Buenas prácticas

- Mantén cada Durable Object acotado a una entidad o sala específica para escalar horizontalmente de forma natural.
- Consulta las novedades de configuración (`exports` declarativo vs `migrations` según tu versión de Wrangler).

## Ejercicio propuesto

Añade un método `reset()` al Durable Object `Counter` e invócalo desde el Worker cuando llegue una petición `DELETE /?id=...`.

## Resumen

Los Durable Objects ofrecen estado con consistencia fuerte, SQLite embebido y coordinación en tiempo real por entidad, completando la tríada de datos junto a KV y D1.

## Documentación oficial

- [Documentación oficial de Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [API de SQLite en Durable Objects](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)
