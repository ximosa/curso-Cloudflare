---
title: Migraciones de bases de datos en D1
description: Versiona y aplica cambios de esquema en Cloudflare D1 de forma reproducible en local, staging y producción con wrangler d1 migrations.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 11
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Crear, versionar y aplicar migraciones SQL incrementales con Wrangler.
- Mantener sincronizados los esquemas de desarrollo local, `staging` y `production`.
- Aplicar cambios de esquema seguros sin pérdida de datos (*expand-and-contract*).

## Explicación técnica

Editar tablas manualmente en el panel web provoca divergencias imposibles de rastrear entre entornos. Las **migraciones de D1** son archivos `.sql` numerados en la carpeta `migrations/` que Wrangler registra en una tabla interna (`d1_migrations`) para saber exactamente cuáles ya se han ejecutado.

## Ejemplo de código

```bash
# 1. Crear una nueva migración numerada
npx wrangler d1 migrations create curso-db add_notes_table

# 2. Ver migraciones pendientes en local o remoto
npx wrangler d1 migrations list curso-db --local
npx wrangler d1 migrations list curso-db --remote

# 3. Aplicar migraciones en local
npx wrangler d1 migrations apply curso-db --local

# 4. Aplicar migraciones en producción (en CI/CD o antes del deploy)
npx wrangler d1 migrations apply curso-db --remote
```

Ejemplo de migración evolutiva (`migrations/0002_add_archived_flag.sql`):

```sql title="migrations/0002_add_archived_flag.sql"
ALTER TABLE notes
	ADD COLUMN archived INTEGER NOT NULL DEFAULT 0 CHECK (archived IN (0, 1));

CREATE INDEX IF NOT EXISTS idx_notes_user_archived
	ON notes (user_id, archived, updated_at DESC);
```

## Explicación del código

1. Cada archivo en `migrations/` es **inmutable** una vez aplicado en producción: los cambios posteriores siempre van en una nueva migración (`0003_...sql`).
2. `ADD COLUMN ... DEFAULT 0`: permite añadir columnas nuevas sin romper filas antiguas ni código desplegado durante la transición.

## Aplicación práctica

Añade scripts en `package.json`:

```json title="package.json"
{
	"scripts": {
		"db:migrate:local": "wrangler d1 migrations apply curso-db --local",
		"db:migrate:remote": "wrangler d1 migrations apply curso-db --remote"
	}
}
```

## Errores habituales

- **Editar un archivo `0001_initial.sql` que ya fue aplicado en producción**: D1 no lo volverá a ejecutar porque ya figura en `d1_migrations`.
- **Desplegar código nuevo que lee una columna nueva antes de aplicar la migración remota**.

## Buenas prácticas

- Aplica migraciones compatibles hacia atrás **antes** de desplegar la nueva versión del Worker.
- Haz un respaldo mental/registro de Time Travel antes de operaciones destructivas (`DROP TABLE`, borrado de columnas).

## Ejercicio propuesto

Crea dos migraciones incrementales locales: `0001_create_notes.sql` y `0002_add_priority_column.sql`, aplícalas con `migrations apply --local` y comprueba con `migrations list --local` que no quedan pendientes.

## Resumen

`wrangler d1 migrations` convierte el esquema de tu base de datos en código versionado y reproducible entre todos tus entornos.

## Documentación oficial

- [Migraciones en Cloudflare D1](https://developers.cloudflare.com/d1/reference/migrations/)
