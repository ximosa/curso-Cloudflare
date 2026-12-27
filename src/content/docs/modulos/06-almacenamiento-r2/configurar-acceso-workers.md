---
title: Configurar el acceso a R2 desde Workers
description: Vincula buckets de Cloudflare R2 en wrangler.jsonc, genera los tipos TypeScript con wrangler types y verifica operaciones básicas.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 3
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Configurar la sección `r2_buckets` en `wrangler.jsonc` para múltiples entornos.
- Regenerar `worker-configuration.d.ts` con `env.<BINDING>: R2Bucket`.

## Explicación técnica

El acceso desde un Worker a R2 mediante bindings es la opción más rápida y segura: no necesita claves S3, firmas AWS Signature v4 ni gestión de rotación de credenciales.

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "media-api",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"r2_buckets": [
		{
			"binding": "MEDIA",
			"bucket_name": "curso-media-dev"
		}
	],
	"env": {
		"production": {
			"name": "media-api-prod",
			"r2_buckets": [
				{
					"binding": "MEDIA",
					"bucket_name": "curso-media-prod"
				}
			]
		}
	}
}
```

```bash
# Generar tipos actualizados
npx wrangler types
```

Verificación mínima en TypeScript:

```ts title="src/index.ts"
export default {
	async fetch(_request: Request, env: Env): Promise<Response> {
		const listed = await env.MEDIA.list({ limit: 10 });
		return Response.json({
			objects: listed.objects.map((o) => ({
				key: o.key,
				size: o.size,
				uploaded: o.uploaded,
			})),
		});
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `binding: "MEDIA"`: expone el bucket en `env.MEDIA`.
2. `bucket_name`: referencia el bucket correspondiente a cada entorno (`dev` vs `prod`).
3. `env.MEDIA.list({ limit: 10 })`: devuelve objetos del bucket con paginación mediante cursor.

## Aplicación práctica

Usa siempre bindings R2 cuando el Worker controle la lógica de negocio (autenticación, validación de MIME, metadatos). Reserva credenciales S3 de R2 solo para herramientas externas (backups automáticos, SDKs de terceros o URLs prefirmadas).

## Errores habituales

- **Apuntar el entorno local al mismo bucket de producción**.
- **Olvidar reiniciar `wrangler dev` después de añadir `r2_buckets` en `wrangler.jsonc`**.

## Buenas prácticas

- Declara explícitamente `r2_buckets` en cada entorno (`production`, `staging`).
- Añade `preview_bucket_name` si necesitas pruebas remotas aisladas.

## Ejercicio propuesto

Añade el binding `MEDIA` a tu `wrangler.jsonc`, ejecuta `npx wrangler types` y prueba el endpoint de listado con `npx wrangler dev`.

## Resumen

Vincular R2 mediante `r2_buckets` en `wrangler.jsonc` te da acceso nativo, tipado y sin claves a tus archivos desde cualquier Worker.

## Documentación oficial

- [Usar R2 desde Workers](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/)
