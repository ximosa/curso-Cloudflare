---
title: Operaciones CRUD completas con D1
description: Implementa un repositorio CRUD completo en TypeScript para Cloudflare D1 con creación, lectura paginada, actualización parcial y borrado seguro.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 10
level: Intermedio
duration: 16 min
---

## Objetivos de aprendizaje

- Construir un repositorio CRUD reutilizable respaldado por Cloudflare D1.
- Controlar `404` correctamente usando `meta.changes` y `RETURNING`.
- Integrar el repositorio con las rutas REST vistas en el Módulo 04.

## Explicación técnica

Sustituir el `Map` temporal del Módulo 04 por un repositorio D1 real mantiene intactos los endpoints REST y añade persistencia SQL duradera en producción.

## Ejemplo de código

```ts title="src/repositories/notes.repo.ts"
export interface NoteRow {
	id: string;
	user_id: string;
	title: string;
	content: string;
	created_at: string;
	updated_at: string;
}

export function createNotesRepo(db: D1Database) {
	return {
		async listByUser(userId: string, limit = 20, offset = 0): Promise<NoteRow[]> {
			const { results } = await db
				.prepare(
					`SELECT id, user_id, title, content, created_at, updated_at
					 FROM notes
					 WHERE user_id = ?
					 ORDER BY updated_at DESC
					 LIMIT ? OFFSET ?`
				)
				.bind(userId, limit, offset)
				.all<NoteRow>();
			return results;
		},

		async findByIdForUser(id: string, userId: string): Promise<NoteRow | null> {
			return db
				.prepare(
					`SELECT id, user_id, title, content, created_at, updated_at
					 FROM notes
					 WHERE id = ? AND user_id = ?`
				)
				.bind(id, userId)
				.first<NoteRow>();
		},

		async create(userId: string, title: string, content: string): Promise<NoteRow> {
			const id = crypto.randomUUID();
			const now = new Date().toISOString();
			const row = await db
				.prepare(
					`INSERT INTO notes (id, user_id, title, content, created_at, updated_at)
					 VALUES (?, ?, ?, ?, ?, ?)
					 RETURNING id, user_id, title, content, created_at, updated_at`
				)
				.bind(id, userId, title, content, now, now)
				.first<NoteRow>();

			if (!row) {
				throw new Error('No se pudo crear la nota');
			}
			return row;
		},

		async update(
			id: string,
			userId: string,
			changes: { title?: string; content?: string }
		): Promise<NoteRow | null> {
			const now = new Date().toISOString();
			return db
				.prepare(
					`UPDATE notes
					 SET title = COALESCE(?, title),
					     content = COALESCE(?, content),
					     updated_at = ?
					 WHERE id = ? AND user_id = ?
					 RETURNING id, user_id, title, content, created_at, updated_at`
				)
				.bind(changes.title ?? null, changes.content ?? null, now, id, userId)
				.first<NoteRow>();
		},

		async remove(id: string, userId: string): Promise<boolean> {
			const result = await db
				.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?')
				.bind(id, userId)
				.run();
			return result.meta.changes > 0;
		},
	};
}
```

## Explicación del código

1. `WHERE id = ? AND user_id = ?`: aplica aislamiento multiusuario directamente en la consulta SQL para impedir que un usuario lea o borre notas ajenas (*IDOR*).
2. `COALESCE(?, title)`: si el `PATCH` no envía `title` (pasa `null`), conserva el valor actual en SQLite en una sola sentencia atómica.
3. `result.meta.changes > 0`: permite devolver `204` cuando se borró la fila o `404` cuando no existía.

## Aplicación práctica

Combina `createNotesRepo(env.DB)` con tus rutas REST del Módulo 04 y añade comprobación de `if (!updated) throw new AppError('Nota no encontrada', 404, 'NOT_FOUND')`.

## Errores habituales

- **Hacer `SELECT` para buscar por ID sin comprobar el propietario (`user_id`)**.
- **Ignorar `result.meta.changes` en `DELETE` y devolver siempre `204` aunque el ID no exista**.

## Buenas prácticas

- Incluye `updated_at` en cada `UPDATE`.
- Mantén todas las columnas listadas explícitamente en lugar de `SELECT *`.

## Ejercicio propuesto

Añade un método `searchByUser(userId, query, limit)` al repositorio anterior usando `title LIKE ?` con el patrón `%${query}%` pasado de forma segura mediante `.bind()`.

## Resumen

Un repositorio D1 con consultas parametrizadas, aislamiento por `user_id`, `COALESCE` para actualizaciones parciales y `RETURNING` ofrece un CRUD conciso, atómico y seguro.

## Documentación oficial

- [D1 Worker API Reference](https://developers.cloudflare.com/d1/worker-api/)
