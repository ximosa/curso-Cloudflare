---
title: Consultar logs en producción con criterio
description: Filtra logs en tiempo real con wrangler tail y realiza búsquedas eficaces en Workers Logs sin saturar el ruido ni exponer datos sensibles.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 8
level: Avanzado
duration: 10 min
---

## Objetivos de aprendizaje

- Dominar los filtros avanzados de `wrangler tail` para diagnosticar incidentes en segundos.
- Diseñar logs estructurados útiles y libres de datos personales (PII) o credenciales.

## Explicación técnica

Un buen log responde tres preguntas en segundos: **qué ocurrió**, **en qué ruta/petición (`requestId`)** y **por qué falló**. Un mal log imprime objetos enteros de `request.headers` o volcados sin contexto que esconden el problema real.

## Ejemplo de código

```bash
# Filtrar solo errores en producción
npx wrangler tail --env production --status error

# Buscar un requestId específico proporcionado por un usuario
npx wrangler tail --env production --search "7c4f2a90-..."

# Filtrar por método HTTP
npx wrangler tail --env production --method POST

# Salida JSON cruda para procesar con jq
npx wrangler tail --env production --format json | jq '.logs'
```

## Explicación del código

1. `--search`: localiza una traza exacta usando el `requestId` que tu API devolvió en la respuesta `500`.
2. `--format json | jq`: permite encadenar filtros avanzados desde terminal durante un incidente.

## Aplicación práctica

Anota siempre la versión desplegada (`version`) y la duración (`durationMs`) en el log final de cada petición para comparar si un error comenzó tras un despliegue concreto.

## Errores habituales

- **Imprimir `Authorization`, `Cookie`, contraseñas o correos completos en logs de producción**.

## Buenas prácticas

- Registra un único log resumen por petición en el middleware `withLogging` y `console.error` únicamente en excepciones reales.

## Ejercicio propuesto

Añade el campo `status` y `durationMs` a tu log de petición y usa `npx wrangler tail --status error --format pretty` mientras provocas un error controlado en local o `staging`.

## Resumen

Con logs JSON concisos, `requestId` y los filtros de `wrangler tail` puedes localizar la causa raíz de cualquier incidente de producción en cuestión de minutos.

## Documentación oficial

- [Workers Logs y consultas](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
- [Referencia wrangler tail](https://developers.cloudflare.com/workers/wrangler/commands/#tail)
