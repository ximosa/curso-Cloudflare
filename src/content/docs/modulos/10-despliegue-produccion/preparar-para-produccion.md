---
title: Preparar una aplicación para producción
description: Prepara tu Worker o aplicación Astro para tráfico real revisando tipos, compatibilidad, observabilidad, secretos, índices SQL y errores controlados.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 1
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Ejecutar una lista previa de preparación antes de lanzar un Worker a producción.
- Confirmar que no quedan rutas de depuración, secretos en código ni consultas sin índices.

## Explicación técnica

Que un proyecto funcione en `wrangler dev` no garantiza que esté listo para usuarios reales. En producción se multiplican los casos límite: peticiones malformadas, tráfico automatizado, fallos puntuales de APIs externas y migraciones concurrentes.

## Conceptos fundamentales

Checklist técnica de lanzamiento:
1. **`compatibility_date` actualizada** y flags revisados.
2. **Observabilidad activada** (`"observability": { "enabled": true }`).
3. **Verificación de tipos y empaquetado**: `npx wrangler types && npx tsc --noEmit && npx wrangler deploy --dry-run`.
4. **Migraciones D1 aplicadas** en el entorno destino.
5. **Secretos cargados** con `wrangler secret put` (no heredados de `.dev.vars`).
6. **Límites defensivos**: paginación máxima, timeouts en `fetch`, tamaño máximo de cuerpos y rate limiting.

## Ejemplo de código

```json title="package.json"
{
	"scripts": {
		"cf-typegen": "wrangler types",
		"typecheck": "tsc --noEmit",
		"build:check": "wrangler deploy --dry-run",
		"predeploy": "npm run cf-typegen && npm run typecheck && npm run build:check",
		"deploy": "wrangler deploy"
	}
}
```

## Explicación del código

1. `predeploy`: npm ejecuta automáticamente las comprobaciones previas cada vez que lanzas `npm run deploy`.
2. Si falla cualquier tipo o error de configuración en `wrangler.jsonc`, el despliegue se detiene antes de afectar producción.

## Aplicación práctica

Realiza siempre un *smoke test* tras el despliegue comprobando `/api/health`, una operación de lectura real y una petición inválida (`400`/`404`).

## Errores habituales

- **Desplegar desde un árbol Git sucio con cambios sin confirmar**.
- **Olvidar eliminar rutas temporales `/seed` o `/debug`**.

## Buenas prácticas

- Automatiza el despliegue desde CI/CD en lugar de ejecutar `wrangler deploy` manualmente desde portátiles.

## Ejercicio propuesto

Añade el script `predeploy` anterior a tu proyecto y prueba que un error intencional de TypeScript bloquea el despliegue antes de contactar con Cloudflare.

## Resumen

Preparar un Worker para producción consiste en automatizar comprobaciones de tipos, compatibilidad, observabilidad, secretos, migraciones y límites defensivos.

## Documentación oficial

- [Buenas prácticas de producción en Workers](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
