---
title: Consultas SQL desde Workers
description: Aprende a usar prepare, bind, first, all, run y batch en Cloudflare D1 para ejecutar consultas parametrizadas y transacciones atómicas.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 9
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Dominar los cuatro métodos de ejecución de D1: `first()`, `all()`, `run()` y `batch()`.
- Usar `.bind()` correctamente para prevenir inyección SQL.
- Agrupar escrituras relacionadas en una transacción atómica con `db.batch()`.

## Explicación técnica

La API de D1 en Workers se apoya en **sentencias preparadas** (`db.prepare(sql)`).

| Método | Qué devuelve | Cuándo usarlo |
| :-- | :-- | :-- |
| `.first<T>()` | Primera fila o `null` | Buscar un registro por ID o `COUNT(*)` |
| `.all<T>()` | `{ results: T[], meta, success }` | Listados y búsquedas |
| `.run()` | `{ meta: { changes, duration, ... } }` | `INSERT`, `UPDATE`, `DELETE` |
| `db.batch([...])` | Array de resultados en transacción | Varias consultas o escrituras atómicas |

## Ejemplo de código

```ts title="src/repositories/orders.repo.ts"
export async function transferCredits(
	db: D1Database,
	fromUserId: string,
	toUserId: string,
	amount: number
): Promise<boolean> {
	const results = await db.batch([
		db
			.prepare(
				'UPDATE wallets SET balance = balance - ? WHERE user_id = ? AND balance >= ?'
			)
			.bind(amount, fromUserId, amount),
		db
			.prepare(
				'UPDATE wallets SET balance = balance + ? WHERE user_id = ?'
			)
			.bind(amount, toUserId),
		db
			.prepare(
				'INSERT INTO wallet_logs (id, from_user, to_user, amount) VALUES (?, ?, ?, ?)'
			)
			.bind(crypto.randomUUID(), fromUserId, toUserId, amount),
	]);

	return results[0].meta.changes === 1 && results[1].meta.changes === 1;
}

export async function getUserWithStats(db: D1Database, userId: string) {
	const [userRes, countRes] = await db.batch([
		db
			.prepare('SELECT id, name, email FROM users WHERE id = ?')
			.bind(userId),
		db
			.prepare('SELECT COUNT(*) AS notesCount FROM notes WHERE user_id = ?')
			.bind(userId),
	]);

	return {
		user: userRes.results[0] ?? null,
		notesCount: (countRes.results[0] as { notesCount?: number } | undefined)?.notesCount ?? 0,
	};
}
```

## Explicación del código

1. `db.batch([...])`: envía todas las sentencias en un único viaje de red y las ejecuta en una transacción SQLite; si alguna falla, revierte el lote completo.
2. En lecturas (`getUserWithStats`), `batch()` reduce la latencia a un solo round-trip frente a dos `await` secuenciales.
3. `results[0].meta.changes`: permite comprobar exactamente si el `UPDATE` afectó una fila.

## Aplicación práctica

También puedes usar `RETURNING *` en SQLite/D1 al hacer `INSERT` o `UPDATE` para evitar una segunda consulta `SELECT`:

```ts
const created = await db
	.prepare('INSERT INTO notes (id, user_id, title, content) VALUES (?, ?, ?, ?) RETURNING *')
	.bind(id, userId, title, content)
	.first();
```

## Errores habituales

- **Interpolar variables con template strings `` `SELECT * FROM users WHERE id = '${id}'` ``**: vulnerabilidad crítica de inyección SQL.
- **Usar `.first()` y no comprobar `null`**: provoca excepciones `TypeError: Cannot read properties of null`.

## Buenas prácticas

- Usa `batch()` siempre que ejecutes 2 o más consultas independientes o escrituras dependientes entre sí.
- Aprovecha `RETURNING` para simplificar `INSERT` y `UPDATE`.

## Ejercicio propuesto

Escribe una función `createOrderWithItems(db, order, items)` que inserte la cabecera del pedido y cada línea usando `db.batch()` para asegurar atomicidad.

## Resumen

En D1, `.prepare().bind()` protege tus consultas contra inyección SQL, `RETURNING` ahorra lecturas y `db.batch()` ofrece atomicidad transaccional y menos round-trips de red.

## Documentación oficial

- [D1 Worker API (prepare, bind, batch)](https://developers.cloudflare.com/d1/worker-api/d1-database/)
