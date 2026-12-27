---
title: Diseñar tablas y relaciones en D1
description: Modela relaciones uno-a-muchos y muchos-a-muchos con claves foráneas, borrado en cascada e índices eficientes en Cloudflare D1 (SQLite).
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 8
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Diseñar relaciones `1:N` y `N:M` en SQLite/D1 usando `FOREIGN KEY`.
- Elegir entre `ON DELETE CASCADE`, `ON DELETE SET NULL` y `ON DELETE RESTRICT`.
- Crear índices en claves foráneas para acelerar `JOIN`s y borrados.

## Explicación técnica

D1 soporta claves foráneas completas de SQLite. Declarar relaciones explícitas en el esquema protege la integridad de los datos incluso si un bug en la aplicación intenta insertar una nota con un `user_id` inexistente.

## Ejemplo de código

```sql title="migrations/0001_schema.sql"
CREATE TABLE users (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	email TEXT NOT NULL UNIQUE,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Relación 1:N (un usuario tiene muchas notas)
CREATE TABLE notes (
	id TEXT PRIMARY KEY,
	user_id TEXT NOT NULL,
	title TEXT NOT NULL,
	content TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
	updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
	FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Tabla de etiquetas y relación N:M
CREATE TABLE tags (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL UNIQUE
);

CREATE TABLE note_tags (
	note_id TEXT NOT NULL,
	tag_id TEXT NOT NULL,
	PRIMARY KEY (note_id, tag_id),
	FOREIGN KEY (note_id) REFERENCES notes (id) ON DELETE CASCADE,
	FOREIGN KEY (tag_id) REFERENCES tags (id) ON DELETE CASCADE
);

CREATE INDEX idx_notes_user_updated ON notes (user_id, updated_at DESC);
CREATE INDEX idx_note_tags_tag ON note_tags (tag_id);
```

## Explicación del código

1. `ON DELETE CASCADE`: al eliminar un usuario, SQLite borra automáticamente sus notas y asociaciones `note_tags` sin dejar filas huérfanas.
2. `PRIMARY KEY (note_id, tag_id)`: evita asignar la misma etiqueta dos veces a la misma nota.
3. `idx_notes_user_updated`: acelera el listado más frecuente de la aplicación (`WHERE user_id = ? ORDER BY updated_at DESC`).

## Aplicación práctica

Cuando consultes una nota junto con sus etiquetas, puedes usar `GROUP_CONCAT` o dos consultas paralelas en `env.DB.batch([...])`.

## Errores habituales

- **No indexar la columna de clave foránea**: SQLite no crea automáticamente índices sobre las columnas `FOREIGN KEY`, provocando lentitud al hacer `JOIN` o `DELETE CASCADE`.

## Buenas prácticas

- Usa siempre `ON DELETE RESTRICT` para tablas históricas o contables (como facturas o pedidos) donde borrar un usuario no debe destruir registros legales.
- Mantén claves primarias cortas e inmutables (UUID o `INTEGER`).

## Ejercicio propuesto

Añade una tabla `comments` relacionada `1:N` con `notes` y `users`, incluyendo sus claves foráneas, restricciones y el índice óptimo para listar los comentarios de una nota por fecha ascendente.

## Resumen

Las claves foráneas, `ON DELETE CASCADE/RESTRICT`, tablas intermedias `N:M` e índices explícitos garantizan integridad y buen rendimiento relacional en Cloudflare D1.

## Documentación oficial

- [Claves foráneas en D1](https://developers.cloudflare.com/d1/sql-api/foreign-keys/)
