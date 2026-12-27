---
title: Crear una base de datos D1 y vincularla al Worker
description: Crea tu primera base de datos D1 con Wrangler, configúrala en wrangler.jsonc, genera tipos y comprueba la conexión en local y remoto.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 7
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Crear una base de datos D1 desde la CLI de Wrangler.
- Configurar correctamente `d1_databases` en `wrangler.jsonc`.
- Ejecutar consultas de prueba en local (`--local`) y en remoto (`--remote`).

## Explicación técnica

Crear una base de datos D1 lleva un solo comando. Wrangler devuelve el bloque de configuración exacto con el `database_id` generado para que lo pegues en `wrangler.jsonc`.

## Ejemplo de código

```bash
# 1. Crear la base de datos en tu cuenta de Cloudflare
npx wrangler d1 create curso-db

# 2. Listar bases de datos existentes
npx wrangler d1 list
```

Añade la configuración devuelta a `wrangler.jsonc`:

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "mi-api-d1",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "curso-db",
			"database_id": "<TU_DATABASE_ID>",
			"migrations_dir": "migrations"
		}
	]
}
```

Regenera los tipos TypeScript y ejecuta una consulta rápida de verificación:

```bash
npx wrangler types
npx wrangler d1 execute curso-db --local --command="SELECT sqlite_version() AS version;"
```

## Explicación del código

1. `binding: "DB"`: nombre con el que accederás a la base de datos (`env.DB`).
2. `migrations_dir: "migrations"`: carpeta donde vivirán tus archivos `.sql` numerados.
3. `--local`: ejecuta SQL sobre el archivo SQLite local en `.wrangler/state` (por defecto). Usa `--remote` únicamente cuando quieras consultar o modificar la base en Cloudflare.

## Aplicación práctica

También puedes comprobar el estado de conexión desde un endpoint `/api/health`:

```ts title="src/routes/health.ts"
export async function handleDbHealth(db: D1Database): Promise<Response> {
	const row = await db.prepare('SELECT 1 AS ok').first<{ ok: number }>();
	return Response.json({ status: 'ok', database: row?.ok === 1 ? 'connected' : 'error' });
}
```

## Errores habituales

- **Ejecutar `wrangler d1 execute` olvidando `--remote` y preguntarse por qué la tabla no aparece en producción**.
- **No reiniciar `wrangler dev` ni ejecutar `wrangler types` tras añadir el binding `DB`**.

## Buenas prácticas

- Usa bases de datos separadas para `staging` y `production` dentro del bloque `env` de `wrangler.jsonc`.
- Nunca compartas datos reales de usuarios en entornos de prueba locales.

## Ejercicio propuesto

Crea una base de datos llamada `notas-db` (o usa modo local), agrégala en `wrangler.jsonc`, ejecuta `npx wrangler types` y verifica la versión de SQLite con `wrangler d1 execute --local`.

## Resumen

En tres pasos (`wrangler d1 create`, declarar `d1_databases` en `wrangler.jsonc` y `wrangler types`) tu Worker dispone de una base de datos SQLite lista para desarrollo local y producción global.

## Documentación oficial

- [Primeros pasos con Cloudflare D1](https://developers.cloudflare.com/d1/get-started/)
