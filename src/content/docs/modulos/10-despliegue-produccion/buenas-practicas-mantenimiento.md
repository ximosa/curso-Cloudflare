---
title: Buenas prácticas de mantenimiento a largo plazo
description: Mantén tu plataforma en Cloudflare Workers saludable con actualizaciones planificadas de Wrangler, compatibility_date, limpieza de datos y documentación viva.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 12
level: Avanzado
duration: 11 min
---

## Objetivos de aprendizaje

- Establecer una rutina ligera y sostenible para mantener aplicaciones serverless en producción.
- Actualizar dependencias, `wrangler` y `compatibility_date` sin sorpresas.

## Explicación técnica

Una de las mayores ventajas de Cloudflare Workers es que el mantenimiento operativo es mínimo, pero **mínimo no es cero**. Planificar unas pocas revisiones periódicas mantiene tus proyectos seguros, rápidos y fáciles de evolucionar.

## Conceptos fundamentales

Rutina recomendada de mantenimiento:
- **Semanal / por PR**: `npm run typecheck`, tests y revisión de errores en Observability.
- **Mensual**: revisar `npm outdated`, `npm audit --omit=dev`, uso/costes y limpiar sesiones/archivos temporales expirados (preferiblemente automatizado con un Cron Trigger).
- **Trimestral**: probar la actualización de `compatibility_date` en `staging`, revisar permisos de API Tokens y comprobar restauraciones/exportaciones de D1.

## Ejemplo de código

Ejemplo de **Cron Trigger** semanal para limpieza automática de sesiones expiradas en D1:

```jsonc title="wrangler.jsonc"
{
	"triggers": {
		"crons": ["0 3 * * *"]
	}
}
```

```ts title="src/index.ts"
export interface Env {
	DB: D1Database;
}

export default {
	async fetch(): Promise<Response> {
		return Response.json({ status: 'ok' });
	},

	async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
		ctx.waitUntil(
			env.DB.prepare(
				"DELETE FROM sessions WHERE expires_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now')"
			)
				.run()
				.then((res) => {
					console.log(
						JSON.stringify({
							event: 'cleanup_sessions',
							deletedRows: res.meta.changes,
						})
					);
				})
		);
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `"crons": ["0 3 * * *"]`: ejecuta el mantenimiento todos los días a las 03:00 UTC sin mantener un servidor `cron`.
2. `scheduled`: segundo handler estándar exportable junto a `fetch`.

## Aplicación práctica

Mantén siempre actualizado el `README.md` del proyecto con: arquitectura general, bindings requeridos, nombres de secretos (sin valores), comandos de desarrollo/migración y pasos de despliegue.

## Errores habituales

- **Dejar pasar dos años sin actualizar `wrangler` ni dependencias y tener que hacer una migración dolorosa**.
- **No documentar cómo recuperar un backup ni qué hace cada Cron Trigger**.

## Buenas prácticas

- Actualiza dependencias de una en una en Pull Requests verificadas por CI/CD.
- Prueba los cambios de `compatibility_date` primero en `staging`.

## Ejercicio propuesto

Añade un handler `scheduled` básico a uno de tus proyectos para eliminar registros temporales de prueba y pruébalo en local con `npx wrangler dev --test-scheduled`.

## Resumen

Has completado el recorrido completo del curso: desde los fundamentos de V8 Isolates hasta la operación, automatización y mantenimiento en producción de aplicaciones reales con Cloudflare Workers y Astro.

## Documentación oficial

- [Cron Triggers en Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- [Compatibility dates en Workers](https://developers.cloudflare.com/workers/configuration/compatibility-dates/)
- [Cloudflare Workers Docs](https://developers.cloudflare.com/workers/)
