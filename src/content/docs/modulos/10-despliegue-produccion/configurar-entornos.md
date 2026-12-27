---
title: Configurar entornos (desarrollo, staging y producción)
description: Separa desarrollo, staging y producción en wrangler.jsonc con nombres, dominios, variables y bases de datos D1/R2/KV independientes.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 2
level: Avanzado
duration: 13 min
---

## Objetivos de aprendizaje

- Configurar múltiples entornos aislados en `wrangler.jsonc`.
- Desplegar y operar cada entorno explícitamente con `--env`.

## Explicación técnica

Probar cambios directamente sobre los datos de producción es una fuente constante de incidentes. Con el bloque `env` en `wrangler.jsonc` puedes mantener entornos completamente aislados (nombre del Worker, dominio, D1, KV, R2 y secretos distintos).

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "mi-saas-api",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"observability": { "enabled": true },
	"vars": {
		"APP_ENV": "development",
		"ALLOWED_ORIGINS": "http://localhost:4321"
	},
	"env": {
		"staging": {
			"name": "mi-saas-api-staging",
			"vars": {
				"APP_ENV": "staging",
				"ALLOWED_ORIGINS": "https://staging.midominio.com"
			},
			"d1_databases": [
				{
					"binding": "DB",
					"database_name": "saas-db-staging",
					"database_id": "<STAGING_DB_ID>"
				}
			]
		},
		"production": {
			"name": "mi-saas-api-production",
			"routes": [
				{ "pattern": "api.midominio.com", "custom_domain": true }
			],
			"vars": {
				"APP_ENV": "production",
				"ALLOWED_ORIGINS": "https://midominio.com"
			},
			"d1_databases": [
				{
					"binding": "DB",
					"database_name": "saas-db-production",
					"database_id": "<PROD_DB_ID>"
				}
			]
		}
	}
}
```

Comandos por entorno:

```bash
# Desplegar a staging
npx wrangler deploy --env staging

# Desplegar a producción
npx wrangler deploy --env production

# Aplicar migraciones en staging
npx wrangler d1 migrations apply saas-db-staging --env staging --remote
```

## Explicación del código

1. Los bindings (`d1_databases`, `r2_buckets`, `kv_namespaces`) y `vars` **no se heredan** automáticamente dentro de `env.<nombre>`: se declaran de forma explícita en cada entorno.
2. El flag `--env production` evita desplegar por accidente al Worker equivocado.

## Aplicación práctica

También puedes cargar secretos independientes para cada entorno con `npx wrangler secret put API_KEY --env staging` y `--env production`.

## Errores habituales

- **Apuntar `staging` y `production` al mismo `database_id` o `bucket_name`**.

## Buenas prácticas

- Incluye `APP_ENV` en tus logs estructurados para saber inmediatamente en qué entorno ocurrió una incidencia.

## Ejercicio propuesto

Define los entornos `staging` y `production` en tu `wrangler.jsonc` y ejecuta `npx wrangler deploy --env staging --dry-run` para verificar que la configuración es válida.

## Resumen

Separar desarrollo, `staging` y `production` con recursos propios en `wrangler.jsonc` te permite validar cambios y migraciones con seguridad antes de llegar a tus usuarios.

## Documentación oficial

- [Entornos en Wrangler](https://developers.cloudflare.com/workers/wrangler/environments/)
