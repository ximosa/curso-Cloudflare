---
title: Desplegar aplicaciones de forma segura y repetible
description: Adopta estrategias profesionales de despliegue con migraciones compatibles, dry-run, despliegues graduales y smoke tests automáticos.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 5
level: Avanzado
duration: 11 min
---

## Objetivos de aprendizaje

- Ejecutar despliegues previsibles evitando indisponibilidad durante cambios de esquema.
- Verificar cada publicación con un *smoke test* automatizado tras el `deploy`.

## Explicación técnica

El orden importa en despliegues con base de datos. Un cambio seguro sigue la secuencia **expand-and-contract**:
1. Aplica migración compatible con el código actual (por ejemplo, añadir columna nullable o con `DEFAULT`).
2. Despliega el nuevo Worker que usa la nueva columna.
3. En un despliegue posterior, elimina columnas antiguas que ya nadie referencia.

## Ejemplo de código

```bash
# 1. Validación previa
npx wrangler types
npx tsc --noEmit
npx wrangler deploy --env production --dry-run

# 2. Migraciones D1 compatibles hacia atrás
npx wrangler d1 migrations apply saas-db-production --env production --remote

# 3. Despliegue del Worker
npx wrangler deploy --env production

# 4. Smoke test automático
curl -sf https://api.midominio.com/api/health | grep -q '"status":"ok"'
```

## Explicación del código

1. `curl -sf`: falla con código distinto de cero si el endpoint devuelve error HTTP (`4xx`/`5xx`) o no responde.
2. Si falla el paso 4 en CI/CD, el pipeline alerta inmediatamente para ejecutar `wrangler rollback`.

## Aplicación práctica

Para cambios críticos de alto tráfico, utiliza **Gradual Deployments** (`wrangler versions upload` + `wrangler versions deploy`) para enviar primero el 10 % del tráfico a la nueva versión antes de pasar al 100 %.

## Errores habituales

- **Borrar o renombrar una columna D1 antes de actualizar el Worker que aún la consulta**.

## Buenas prácticas

- Mantén los despliegues pequeños y frecuentes; resultan mucho más fáciles de diagnosticar y revertir.

## Ejercicio propuesto

Escribe un pequeño script shell `scripts/smoke-test.sh` que compruebe `/api/health` (`200`) y una ruta inexistente (`/api/no-existe`, `404`).

## Resumen

Aplicar migraciones compatibles antes del código, validar con `dry-run` y lanzar un smoke test tras cada publicación hace tus despliegues seguros y previsibles.

## Documentación oficial

- [Gradual Deployments en Workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/gradual-deployments/)
