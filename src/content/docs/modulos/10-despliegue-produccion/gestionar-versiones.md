---
title: Gestionar versiones y rollbacks
description: Domina versiones inmutables, despliegues graduales (canary) y reversión inmediata con wrangler versions y wrangler rollback.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 9
level: Avanzado
duration: 11 min
---

## Objetivos de aprendizaje

- Subir versiones sin enviar todavía tráfico de producción (`wrangler versions upload`).
- Realizar despliegues graduales (*canary*) y revertir una versión defectuosa en segundos.

## Explicación técnica

Cada publicación en Cloudflare Workers genera una **versión inmutable**. Gracias a ello puedes desplegar una nueva versión primero al **10 %** del tráfico real, comprobar los logs y métricas, y luego subir al **100 %** o volver atrás instantáneamente si algo se degrada.

## Ejemplo de código

```bash
# 1. Subir una nueva versión sin activarla todavía (obtiene preview URL)
npx wrangler versions upload --env production

# 2. Listar versiones recientes
npx wrangler versions list --env production

# 3. Enviar 10% del tráfico a la nueva versión y mantener 90% en la estable
npx wrangler versions deploy <VERSION_ESTABLE>@90% <NUEVA_VERSION>@10% --env production

# 4. Promover al 100% tras verificar métricas
npx wrangler versions deploy <NUEVA_VERSION>@100% --env production

# Reversión rápida de emergencia al despliegue anterior
npx wrangler rollback --env production
```

## Explicación del código

1. `wrangler versions upload`: ideal para generar una URL de vista previa de una Pull Request o validar un build antes de exponer usuarios reales.
2. `wrangler rollback`: restaura de forma atómica el código anterior en pocos segundos sin recompilar ni volver a hacer `git revert` primero.

## Aplicación práctica

Ten en cuenta que un `rollback` revierte el código del Worker, **no** las migraciones destructivas en D1. Por eso es fundamental mantener las migraciones compatibles hacia atrás.

## Errores habituales

- **Hacer cambios destructivos en D1 en el mismo paso que un despliegue canary**: la versión antigua del 90 % empezará a fallar.

## Buenas prácticas

- Etiqueta releases importantes en Git (`git tag v1.4.0`) y anota su Version ID en tu historial de cambios.

## Ejercicio propuesto

Ejecuta `npx wrangler versions list` en un Worker de prueba y practica el flujo de rollback controlado en un entorno no productivo.

## Resumen

El versionado inmutable y los despliegues graduales reducen enormemente el riesgo de cada publicación y garantizan recuperación inmediata con `wrangler rollback`.

## Documentación oficial

- [Versiones y despliegues en Workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/)
