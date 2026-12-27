---
title: Desarrollo local con Wrangler
description: Domina wrangler dev para ejecutar tu Worker en local con recarga instantánea, variables locales en .dev.vars y emulación fiel de bindings.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 7
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Ejecutar y recargar tu Worker localmente usando `wrangler dev`.
- Configurar secretos locales de desarrollo de forma segura con `.dev.vars`.
- Entender cómo persiste datos localmente el directorio `.wrangler/state`.

## Explicación técnica

`wrangler dev` ejecuta tu Worker dentro del runtime local `workerd`. Cada vez que guardas un archivo en `src/`, recompila y recarga en cuestión de milisegundos sin desplegar a la nube. Además simula KV, D1, R2 y Durable Objects de forma persistente en disco dentro de `.wrangler/state/v3/`.

## Conceptos fundamentales

- **Puerto por defecto**: `http://localhost:8787` (personalizable con `--port`).
- **Archivo `.dev.vars`**: equivalente a `.env` para secretos locales; Wrangler lo inyecta en `env` durante `wrangler dev`.
- **Persistencia local**: los datos que escribes en D1, KV o R2 en local sobreviven entre reinicios gracias a `.wrangler/state`.

## Ejemplo de código

Crea `.dev.vars` en la raíz del proyecto (asegúrate de que esté en `.gitignore`):

```bash title=".dev.vars"
API_SECRET=clave-local-solo-para-desarrollo
EXTERNAL_API_KEY=demo-key-12345
```

Y arranca el servidor con las opciones útiles más habituales:

```bash
# Arranque estándar en http://localhost:8787
npx wrangler dev

# Usar un puerto específico
npx wrangler dev --port 3001

# Exponer en red local (útil para probar desde móvil)
npx wrangler dev --ip 0.0.0.0 --port 8787

# Usar un entorno concreto definido en wrangler.jsonc
npx wrangler dev --env staging
```

## Explicación del código

1. `.dev.vars`: nunca se sube al desplegar; en producción deberás registrar los valores reales con `npx wrangler secret put`.
2. `--port`: evita conflictos si otro servicio ya utiliza el puerto 8787.
3. `--ip 0.0.0.0`: permite abrir el Worker desde un dispositivo móvil conectado a la misma red Wi-Fi.

## Aplicación práctica

Crea un archivo `.dev.vars.example` sin valores reales y súbelo a Git para que cualquier desarrollador sepa qué variables necesita definir en local:

```bash title=".dev.vars.example"
API_SECRET=
EXTERNAL_API_KEY=
```

## Errores habituales

- **Creer que `.dev.vars` se despliega automáticamente**: no; producción usa secretos gestionados en Cloudflare (`wrangler secret put`).
- **Cambiar `wrangler.jsonc` y esperar que los bindings se refresquen siempre sin reiniciar**: tras añadir nuevos bindings, reinicia `wrangler dev`.
- **Borrar `.wrangler/` sin querer cuando tienes datos de prueba**: si lo borras, necesitarás volver a ejecutar tus migraciones y seeds locales.

## Buenas prácticas

- Versiona `.dev.vars.example` y mantén `.dev.vars` ignorado en Git.
- Ejecuta siempre el desarrollo diario contra bindings locales (`--local` es el comportamiento por defecto) para no contaminar datos reales.

## Ejercicio propuesto

Crea un `.dev.vars` con `DEMO_TOKEN=secreto123` y modifica tu Worker para leer `env.DEMO_TOKEN` en una ruta `/protegido`, devolviendo `401` si no coincide con la cabecera `Authorization: Bearer secreto123` y `200` si coincide.

## Resumen

`wrangler dev` ofrece un entorno local rápido y fiel a producción sobre `workerd`, combinando recarga automática, secretos locales mediante `.dev.vars` y almacenamiento persistente local para bindings.

## Documentación oficial

- [Desarrollo local con Wrangler](https://developers.cloudflare.com/workers/development-testing/)
- [Secretos locales con .dev.vars](https://developers.cloudflare.com/workers/configuration/secrets/#local-development-with-secrets)
