---
title: Qué es Wrangler y cómo funciona
description: "Domina la arquitectura interna de Wrangler: cómo empaqueta con esbuild, simula bindings localmente con workerd y publica tus despliegues."
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 4
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Comprender qué tareas automatiza Wrangler durante el desarrollo local y el despliegue.
- Conocer la relación entre Wrangler, `esbuild`, Miniflare y `workerd`.
- Identificar los grupos principales de comandos que usarás en todo el curso.

## Explicación técnica

Wrangler actúa como el puente entre tu código fuente local y la plataforma Cloudflare. Cuando ejecutas `wrangler dev`, no simula el comportamiento con mocks simplistas en Node.js: levanta el motor real **workerd** en tu máquina y coordina los bindings locales (SQLite para D1, almacenamiento local en `.wrangler/state` para KV y R2).

Cuando ejecutas `wrangler deploy`, Wrangler:
1. Lee y valida `wrangler.jsonc`.
2. Empaqueta tu TypeScript/JavaScript y dependencias con **esbuild**.
3. Sube el bundle resultante y los metadatos de bindings/rutas a la API de Cloudflare.
4. Activa una nueva versión del Worker de forma atómica en toda la red global.

## Conceptos fundamentales

| Subcomando | Qué gestiona |
| :-- | :-- |
| `wrangler dev` | Servidor local con recarga automática y emulación fiel en `workerd` |
| `wrangler deploy` | Empaquetado y despliegue a producción o a un entorno (`--env`) |
| `wrangler types` | Generación de `worker-configuration.d.ts` desde `wrangler.jsonc` |
| `wrangler tail` | Lectura en tiempo real de logs y excepciones de producción |
| `wrangler secret` | Alta, listado y borrado de secretos cifrados |
| `wrangler d1` | Creación, consultas SQL y migraciones en Cloudflare D1 |
| `wrangler kv` | Gestión de namespaces y pares clave/valor en Workers KV |
| `wrangler r2` | Gestión de buckets y objetos en Cloudflare R2 |
| `wrangler versions` / `rollback` | Versionado, despliegue gradual y reversión rápida |

## Ejemplo de código

Flujo habitual de trabajo desde la terminal:

```bash
# 1. Generar tipos actualizados para bindings
npx wrangler types

# 2. Desarrollar y probar en local
npx wrangler dev

# 3. Verificar empaquetado sin desplegar todavía
npx wrangler deploy --dry-run --outdir=dist

# 4. Desplegar en producción
npx wrangler deploy
```

## Explicación del código

1. `wrangler types`: evita declarar a mano las interfaces de `KVNamespace`, `D1Database` o `R2Bucket`.
2. `wrangler deploy --dry-run --outdir=dist`: excelente verificación previa en CI o local para inspeccionar el bundle generado y comprobar su tamaño sin modificar producción.

## Aplicación práctica

Wrangler te permite gestionar el ciclo de vida completo de un backend web desde una única herramienta: scaffolding, emulación local, migraciones de base de datos, secretos, despliegues y monitorización de logs.

## Errores habituales

- **Desplegar directamente desde una rama sin probar en `--dry-run` o `tsc --noEmit`**: Wrangler compila TypeScript con `esbuild`, que elimina tipos sin comprobar errores de tipado.
- **Confundir estado local con remoto**: los comandos `wrangler d1 execute` operan en local por defecto; para afectar producción hay que añadir `--remote` explícitamente.

## Buenas prácticas

- Combina siempre `tsc --noEmit` + `wrangler deploy --dry-run` en tus comprobaciones previas al despliegue.
- Usa `--local` / `--remote` de forma consciente al manipular bases de datos.

## Ejercicio propuesto

Ejecuta `npx wrangler --help` y `npx wrangler d1 --help` en tu terminal para explorar los subcomandos disponibles. Identifica cuál sirve para aplicar migraciones y cuál para inspeccionar logs.

## Resumen

Wrangler unifica empaquetado (`esbuild`), ejecución local fiel (`workerd`), gestión de bindings (KV/D1/R2/DO) y despliegue global atómico en una sola CLI.

## Documentación oficial

- [Comandos de Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/)
- [Runtime workerd en GitHub](https://github.com/cloudflare/workerd)
