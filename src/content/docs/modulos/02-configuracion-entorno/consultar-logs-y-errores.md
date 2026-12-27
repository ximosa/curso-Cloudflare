---
title: Consultar logs y solucionar errores
description: Aprende a inspeccionar logs en vivo con wrangler tail, activar Workers Logs persistentes y diagnosticar excepciones habituales en producción.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 10
level: Inicial
duration: 14 min
---

## Objetivos de aprendizaje

- Leer trazas en tiempo real de un Worker en producción con `wrangler tail`.
- Filtrar por estado HTTP, errores o texto para encontrar la causa raíz rápidamente.
- Activar logs persistentes mediante `observability` en `wrangler.jsonc`.

## Explicación técnica

Cuando un endpoint falla en producción, nunca devuelvas el *stack trace* al usuario. En su lugar, registra información estructurada en el servidor y consúltala desde tu terminal con `wrangler tail` o desde el panel de observabilidad de Cloudflare (**Workers & Pages → tu Worker → Observability / Logs**).

## Conceptos fundamentales

- **`wrangler tail`**: abre un flujo en tiempo real de peticiones, `console.log`, `console.error` y excepciones no capturadas.
- **Workers Logs (`observability`)**: almacena y permite buscar logs históricos en el panel de Cloudflare.
- **Exception status**: cuando un Worker lanza un error no capturado, Cloudflare responde con código `1101` (Worker threw exception) y registra el evento en los logs.

## Ejemplo de código

Activa la observabilidad en `wrangler.jsonc`:

```jsonc title="wrangler.jsonc"
{
	"observability": {
		"enabled": true
	}
}
```

Emite logs estructurados en JSON para que sean fáciles de leer y filtrar:

```ts title="src/index.ts"
export default {
	async fetch(request: Request): Promise<Response> {
		const requestId = crypto.randomUUID();
		const url = new URL(request.url);

		try {
			if (url.pathname === '/error-demo') {
				throw new Error('Fallo controlado de prueba');
			}

			console.log(
				JSON.stringify({
					level: 'info',
					requestId,
					method: request.method,
					path: url.pathname,
				})
			);

			return Response.json({ ok: true, requestId });
		} catch (error) {
			console.error(
				JSON.stringify({
					level: 'error',
					requestId,
					path: url.pathname,
					message: error instanceof Error ? error.message : 'Error desconocido',
				})
			);

			return Response.json(
				{ error: 'Error interno', requestId },
				{ status: 500 }
			);
		}
	},
} satisfies ExportedHandler;
```

Comandos útiles para consultar logs en vivo:

```bash
# Ver todos los logs en vivo
npx wrangler tail

# Filtrar únicamente peticiones con error
npx wrangler tail --status error

# Filtrar por entorno específico
npx wrangler tail --env production

# Salida formateada legible
npx wrangler tail --format pretty
```

## Explicación del código

1. `crypto.randomUUID()`: genera un `requestId` único por petición que puedes devolver al usuario para localizar exactamente su fallo en los logs.
2. `JSON.stringify(...)`: produce logs estructurados que permiten filtrar por `requestId`, `level` o `path`.
3. `--status error`: evita saturar la terminal con peticiones `200 OK` cuando investigas un incidente.

## Aplicación práctica

| Síntoma / Error | Causa más frecuente | Qué revisar |
| :-- | :-- | :-- |
| **Error 1101** | Excepción JS no capturada | `wrangler tail --status error` |
| **Error 1102** | Límite de CPU excedido | Bucles costosos o parsing masivo |
| **Error de tipo `undefined` en `env`** | Binding o secreto faltante en producción | `wrangler.jsonc` y `wrangler secret list` |
| **404 inesperado en producción** | Ruta o método no coincide | `url.pathname` y `request.method` |

## Errores habituales

- **Imprimir secretos, tokens o datos personales (PII) en `console.log`**: los logs deben ser seguros y no exponer `Authorization` ni contraseñas.
- **No activar `observability` y esperar ver logs históricos**: sin observabilidad habilitada, solo puedes capturar logs en vivo mientras `wrangler tail` esté abierto.

## Buenas prácticas

- Incluye siempre un `requestId` en errores `500`.
- Registra el error real con `console.error` y devuelve un mensaje seguro al cliente.
- Acostúmbrate a probar `wrangler tail` en `staging` antes de necesitarlo en una urgencia de producción.

## Ejercicio propuesto

Añade generación de `requestId` y logs JSON estructurados a tu Worker desplegado. Abre `npx wrangler tail --format pretty` en una terminal, realiza peticiones válidas y una a `/error-demo` en otra, y observa cómo aparecen las trazas.

## Resumen

Con `observability` habilitado en `wrangler.jsonc`, logs JSON estructurados con `requestId` y `wrangler tail`, dispones de visibilidad completa para diagnosticar y resolver incidentes rápidamente en producción.

## Documentación oficial

- [Observabilidad y Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
- [Comando wrangler tail](https://developers.cloudflare.com/workers/wrangler/commands/#tail)
