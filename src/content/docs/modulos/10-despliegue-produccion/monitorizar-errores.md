---
title: Monitorizar errores en producción
description: Detecta excepciones, picos de errores 5xx y degradación de latencia en Cloudflare Workers usando observabilidad nativa, Tail Workers y alertas.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 7
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Configurar observabilidad integrada en `wrangler.jsonc` para registrar errores e invocaciones.
- Entender cómo emitir métricas y alertas estructuradas ante excepciones `5xx` o `1101`.

## Explicación técnica

Enterarte de una caída por un mensaje de un usuario es tarde. Cloudflare ofrece observabilidad integrada (*Workers Logs*, métricas de errores y latencia) y la posibilidad de conectar **Tail Workers** para reenviar eventos a servicios externos (Sentry, Axiom, Better Stack, Slack).

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"observability": {
		"enabled": true,
		"head_sampling_rate": 1
	}
}
```

Evento estructurado para monitorización de fallos:

```ts title="src/lib/monitor.ts"
export function logErrorEvent(
	context: { requestId: string; method: string; path: string; env: string },
	error: unknown
) {
	console.error(
		JSON.stringify({
			level: 'error',
			event: 'unhandled_exception',
			...context,
			message: error instanceof Error ? error.message : String(error),
			timestamp: new Date().toISOString(),
		})
	);
}
```

## Explicación del código

1. `head_sampling_rate: 1`: registra el 100 % de las invocaciones (en sitios de tráfico masivo puedes bajarlo, por ejemplo a `0.1`, para controlar volumen).
2. Incluir `event: 'unhandled_exception'` y `env` permite crear filtros y alertas precisas en el panel de observabilidad.

## Aplicación práctica

Combina el endpoint `/api/health` con un monitor externo de disponibilidad (*uptime check*) cada 1–5 minutos para recibir notificación inmediata ante cualquier fallo de red o despliegue.

## Errores habituales

- **No monitorizar dependencias externas**: registra también los fallos `502`/`504` devueltos por proveedores de correo o pagos.

## Buenas prácticas

- Vigila especialmente tres indicadores: tasa de errores `5xx` / excepciones, latencia p95 y tiempo medio de CPU.

## Ejercicio propuesto

Añade una comprobación periódica en `/api/health` que valide también D1 (`SELECT 1`) y devuelva `503` si la base de datos no responde.

## Resumen

Activar `observability`, emitir eventos JSON consistentes y añadir un uptime check sobre `/api/health` te avisa antes de que los usuarios reporten el problema.

## Documentación oficial

- [Observabilidad de Cloudflare Workers](https://developers.cloudflare.com/workers/observability/)
