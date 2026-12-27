---
title: Desplegar nuestro primer Worker
description: Publica tu Worker en la red global de Cloudflare usando wrangler deploy, verifica el resultado en HTTPS y aprende a revertir si algo falla.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 9
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Ejecutar un despliegue completo con `wrangler deploy`.
- Verificar que el bundle compila sin errores de tipos ni secretos faltantes.
- Comprobar el Worker en producción sobre HTTPS y saber cómo deshacer un despliegue.

## Explicación técnica

Publicar un Cloudflare Worker no requiere configurar Nginx, certificados SSL ni servidores de aplicaciones. En cuestión de segundos, `wrangler deploy` empaqueta el código, sube el artefacto y lo distribuye en la red global de Cloudflare con TLS automático.

## Conceptos fundamentales

- **Despliegue atómico**: la nueva versión sustituye a la anterior de forma consistente en la red; las peticiones no quedan a medias.
- **Version ID**: cada despliegue genera un identificador único de versión que permite auditoría y rollback instantáneo.
- **Dry run**: validación del empaquetado sin tocar producción.

## Ejemplo de código

Secuencia recomendada para desplegar tu primer Worker:

```bash
# 1. Comprobar tipos TypeScript estrictos
npx tsc --noEmit

# 2. Simular el empaquetado (sin subir nada)
npx wrangler deploy --dry-run

# 3. Desplegar a la red global de Cloudflare
npx wrangler deploy
```

Salida esperada al finalizar:

```text
Total Upload: 1.42 KiB / gzip: 0.71 KiB
Uploaded mi-primer-worker (1.84 sec)
Deployed mi-primer-worker triggers (0.62 sec)
  https://mi-primer-worker.tu-subdominio.workers.dev
Current Version ID: 7f2c9a10-...
```

Y si necesitas volver atrás a una versión anterior:

```bash
# Listar versiones recientes
npx wrangler deployments list

# Revertir a una versión anterior
npx wrangler rollback
```

## Explicación del código

1. `Total Upload` / `gzip`: te indica cuánto pesa realmente el Worker; mantener el bundle ligero mejora el arranque en frío.
2. `https://...workers.dev`: URL pública con HTTPS automático listo para usar.
3. `wrangler rollback`: permite restaurar en segundos la versión estable anterior ante un fallo inesperado.

## Aplicación práctica

Tras desplegar, realiza una comprobación inmediata (*smoke test*):

```bash
curl -i https://mi-primer-worker.tu-subdominio.workers.dev/health
```

Verifica que devuelve `HTTP/2 200`, la cabecera `content-type: application/json` y el cuerpo esperado.

## Errores habituales

- **Olvidar configurar secretos en producción**: `.dev.vars` es solo local; si el Worker requiere `API_KEY`, súbela antes con `npx wrangler secret put API_KEY`.
- **Desplegar sin revisar `wrangler.jsonc`**: el campo `name` define qué Worker se sobrescribe.

## Buenas prácticas

- Ejecuta siempre `npx tsc --noEmit` antes de `wrangler deploy`.
- Conserva en `package.json` scripts claros (`"deploy": "wrangler deploy"`).
- Si usas un entorno de pruebas (`staging`), valida ahí antes de pasar a producción.

## Ejercicio propuesto

Despliega tu Worker de pruebas a tu subdominio `workers.dev`, abre las rutas `/`, `/health` y `/saludo?nombre=TuNombre` con `curl -i` y comprueba la lista de despliegues con `npx wrangler deployments list`.

## Resumen

Desplegar un Worker lleva segundos con `wrangler deploy`, incluye HTTPS automático y registra cada publicación como una versión reversible mediante `wrangler rollback`.

## Documentación oficial

- [Desplegar un Worker con Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/#deploy)
- [Versiones y despliegues](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/)
