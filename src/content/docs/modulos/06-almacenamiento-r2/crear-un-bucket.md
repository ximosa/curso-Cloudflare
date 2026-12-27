---
title: Crear un bucket en R2
description: Crea buckets de Cloudflare R2 con Wrangler CLI, elige nombres coherentes por entorno y aprende a gestionarlos de forma segura.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 2
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Activar R2 en tu cuenta de Cloudflare y crear buckets mediante Wrangler.
- Diferenciar buckets privados (por defecto) de buckets con dominio público personalizado.

## Explicación técnica

Todo bucket R2 nace **privado por defecto**: nadie en Internet puede leer ni escribir objetos salvo que tú lo autorices explícitamente mediante un Worker, un dominio público configurado o URLs prefirmadas (*presigned URLs*).

## Ejemplo de código

```bash
# Crear un bucket en tu cuenta
npx wrangler r2 bucket create app-media-dev

# Listar los buckets existentes
npx wrangler r2 bucket list

# Inspeccionar información del bucket
npx wrangler r2 bucket info app-media-dev

# Subir un archivo de prueba desde la terminal (modo local o remoto)
npx wrangler r2 object put app-media-dev/hola.txt --file=./hola.txt --local
npx wrangler r2 object get app-media-dev/hola.txt --local
```

## Explicación del código

1. `wrangler r2 bucket create`: crea el bucket con almacenamiento automático en la ubicación adecuada.
2. Por defecto puedes añadir `--jurisdiction eu` si tus requisitos regulatorios exigen residencia de datos dentro de la Unión Europea.
3. `--local`: almacena el objeto en `.wrangler/state` durante el desarrollo diario sin consumir operaciones en la nube.

## Aplicación práctica

Usa una convención de nombres clara por entorno:
- `mi-app-media-dev`
- `mi-app-media-staging`
- `mi-app-media-prod`

## Errores habituales

- **Habilitar el acceso público `r2.dev` para un bucket que almacena documentos privados** (como facturas o DNIs).
- **Usar el subdominio `r2.dev` para alto tráfico en producción**: `r2.dev` tiene límites de tasa; conecta un dominio personalizado o sirve a través de un Worker.

## Buenas prácticas

- Mantén privados todos los buckets con contenido sensible o controlado por permisos.
- Configura reglas de ciclo de vida (*lifecycle rules*) para eliminar archivos temporales automáticamente.

## Ejercicio propuesto

Crea un bucket llamado `curso-media-dev`, sube un archivo local de texto con `wrangler r2 object put --local` y comprueba que puedes leerlo con `wrangler r2 object get --local`.

## Resumen

Los buckets de R2 son privados por defecto, se crean en un solo comando con Wrangler y permiten residencia de datos regional y emulación local persistente.

## Documentación oficial

- [Primeros pasos con Cloudflare R2](https://developers.cloudflare.com/r2/get-started/)
- [Comandos Wrangler R2](https://developers.cloudflare.com/workers/wrangler/commands/#r2)
