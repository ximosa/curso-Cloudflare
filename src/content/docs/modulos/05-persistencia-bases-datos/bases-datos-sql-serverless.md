---
title: Bases de datos SQL serverless con SQLite
description: "Domina las particularidades de SQLite en entornos serverless: tipos de datos, fechas ISO 8601, claves foráneas, índices y rendimiento en D1."
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 6
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Entender los tipos de datos reales de SQLite (`TEXT`, `INTEGER`, `REAL`, `BLOB`).
- Modelar booleanos, fechas y precios monetarios correctamente en D1.
- Diseñar índices que reduzcan tanto la latencia como las filas leídas facturables.

## Explicación técnica

Si vienes de PostgreSQL o MySQL, SQLite en D1 tiene algunas diferencias importantes que conviene interiorizar desde el primer día:
- **Fechas**: no hay tipo `TIMESTAMPTZ`; se guardan como `TEXT` en formato ISO 8601 UTC (`datetime('now')` o `new Date().toISOString()`) o como `INTEGER` (Unix epoch).
- **Booleanos**: se guardan como `INTEGER` (`0` = falso, `1` = verdadero) con `CHECK (campo IN (0, 1))`.
- **Claves foráneas**: en D1 se aplican por defecto, pero siempre conviene probar las restricciones en migraciones.
- **Facturación por filas leídas**: un `SELECT` sin índice escanea toda la tabla; con índice, solo lee las filas coincidentes.

## Conceptos fundamentales

| Tipo lógico | Tipo en SQLite / D1 | Ejemplo |
| :-- | :-- | :-- |
| ID único | `TEXT PRIMARY KEY` (UUID) o `INTEGER PRIMARY KEY AUTOINCREMENT` | `'550e8400-...'` |
| Booleano | `INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0, 1))` | `0` / `1` |
| Precio monetario | `INTEGER NOT NULL` (céntimos) | `1999` (19,99 €) |
| Fecha UTC | `TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))` | `'2026-12-27T10:00:00Z'` |
| Metadatos flexibles | `TEXT` (JSON válido) | `'{"theme":"dark"}'` |

## Ejemplo de código

```sql title="migrations/0001_initial.sql"
CREATE TABLE IF NOT EXISTS products (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	slug TEXT NOT NULL UNIQUE,
	price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
	active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
	updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_products_active_created
	ON products (active, created_at DESC);
```

## Explicación del código

1. `CHECK (price_cents >= 0)`: garantiza integridad de precios directamente en el motor SQL.
2. `idx_products_active_created`: índice compuesto optimizado exactamente para la consulta habitual `WHERE active = 1 ORDER BY created_at DESC`.

## Aplicación práctica

Antes de desplegar una consulta pesada en D1, puedes ejecutar `EXPLAIN QUERY PLAN SELECT ...` con `wrangler d1 execute` para comprobar que usa tu índice (`USING INDEX`) en lugar de `SCAN TABLE`.

## Errores habituales

- **Guardar precios como `REAL` (coma flotante)**: produce errores clásicos de redondeo (`0.1 + 0.2 !== 0.3`).
- **Usar `TEXT` con formato local `DD/MM/YYYY` para fechas**: rompe el ordenamiento cronológico en `ORDER BY`. Usa siempre ISO 8601 UTC.

## Buenas prácticas

- Incluye `created_at` y `updated_at` en todas tus entidades principales.
- Nombra los índices con un patrón claro (`idx_<tabla>_<columnas>`).

## Ejercicio propuesto

Escribe una sentencia `CREATE TABLE` para `contact_messages` con `id`, `name`, `email`, `message`, `status` (solo `'new'`, `'read'` o `'archived'`), `created_at` y un índice sobre `(status, created_at DESC)`.

## Resumen

Modelar SQLite con disciplina (`INTEGER` para booleanos y precios en céntimos, `TEXT` ISO 8601 para fechas, restricciones `CHECK` e índices compuestos) aprovecha al máximo el rendimiento y coste de D1.

## Documentación oficial

- [Buenas prácticas y consultas SQL en D1](https://developers.cloudflare.com/d1/sql-api/)
- [Optimización de índices en D1](https://developers.cloudflare.com/d1/best-practices/use-indexes/)
