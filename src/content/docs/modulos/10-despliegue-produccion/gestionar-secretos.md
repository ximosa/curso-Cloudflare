---
title: Gestionar secretos en producción y CI/CD
description: Aprende a rotar, auditar y sincronizar secretos entre Cloudflare Workers y GitHub Actions sin exponer credenciales en código ni logs.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 3
level: Avanzado
duration: 11 min
---

## Objetivos de aprendizaje

- Gestionar secretos por entorno de manera segura en producción y CI/CD.
- Separar el token de despliegue (`CLOUDFLARE_API_TOKEN`) de los secretos de ejecución de la aplicación.

## Explicación técnica

Existen dos categorías distintas de secretos:
1. **Secretos de despliegue** (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`): viven en **GitHub Secrets** y solo los usa CI/CD para publicar.
2. **Secretos de runtime del Worker** (`RESEND_API_KEY`, `ADMIN_API_TOKEN`, `TURNSTILE_SECRET_KEY`): viven cifrados en Cloudflare (`wrangler secret put`).

## Ejemplo de código

```bash
# Auditar qué nombres de secretos existen en cada entorno
npx wrangler secret list --env staging
npx wrangler secret list --env production

# Rotar un secreto de forma interactiva
npx wrangler secret put RESEND_API_KEY --env production
```

## Explicación del código

1. `wrangler secret list` muestra únicamente los nombres de clave, nunca los valores cifrados.
2. En GitHub Actions, guarda `CLOUDFLARE_API_TOKEN` creado con la plantilla mínima (*Edit Cloudflare Workers*) más permisos de D1/R2 si aplicas migraciones en CI.

## Aplicación práctica

Documenta en tu `README.md` la lista de secretos obligatorios (solo nombres, nunca valores) para facilitar la incorporación de nuevos desarrolladores o la creación de un entorno nuevo.

## Errores habituales

- **Usar la Global API Key en GitHub Actions**.
- **Imprimir variables de entorno completas (`console.log(env)`) al depurar**.

## Buenas prácticas

- Revisa y rota tokens de CI/CD periódicamente o cuando alguien salga del equipo.

## Ejercicio propuesto

Crea una tabla en el `README.md` de tu proyecto diferenciando: secretos de CI/CD, secretos de runtime del Worker y variables públicas de `wrangler.jsonc`.

## Resumen

Mantener separados los secretos de CI/CD de los secretos de runtime cifrados en Cloudflare minimiza la superficie de exposición y simplifica la rotación.

## Documentación oficial

- [Secretos en Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/secrets/)
