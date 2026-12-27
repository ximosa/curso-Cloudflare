---
title: Variables y secretos en Workers
description: Gestiona secretos cifrados con wrangler secret y .dev.vars, evita fugas en Git y aprende a rotar claves sin tiempo de inactividad.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 2
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Separar estrictamente configuración pública (`vars`) de secretos (`wrangler secret`).
- Rotar secretos en producción sin interrumpir el servicio.

## Explicación técnica

En Cloudflare, los secretos se almacenan cifrados y solo se descifran en memoria dentro de `env` cuando tu Worker se ejecuta. Nunca aparecen en texto plano en `wrangler.jsonc`, en el panel de inspección ni en los comandos `wrangler secret list`.

## Ejemplo de código

```bash
# Añadir o actualizar un secreto en producción
npx wrangler secret put RESEND_API_KEY

# Añadir un secreto en un entorno concreto
npx wrangler secret put RESEND_API_KEY --env staging

# Cargar múltiples secretos desde un archivo temporal (fuera de Git)
npx wrangler secret bulk .secrets.prod.json

# Listar únicamente los nombres registrados
npx wrangler secret list
```

Verificación segura en tiempo de ejecución:

```ts title="src/lib/secrets.ts"
export function getRequiredEnv(value: string | undefined, key: string): string {
	if (!value || value.trim() === '') {
		throw new Error(`Missing required environment binding: ${key}`);
	}
	return value;
}
```

## Explicación del código

1. `wrangler secret put`: lee el valor por entrada oculta (`stdin`) para no guardarlo en el historial de tu terminal.
2. Rotación sin caída: al ejecutar `wrangler secret put`, Cloudflare publica una nueva versión con el nuevo valor de forma atómica.

## Aplicación práctica

Para rotar una clave crítica sin cortar integraciones externas, acepta temporalmente tanto `KEY_CURRENT` como `KEY_NEXT`, actualiza al proveedor y elimina la clave antigua tras confirmar que no hay tráfico con ella.

## Errores habituales

- **Subir un `.dev.vars` o `.env` con claves reales al repositorio Git**: si ocurre, revoca y rota la clave inmediatamente (borrarla del último commit no la borra del historial).

## Buenas prácticas

- Comprueba en tu `.gitignore` que `.dev.vars` y `.env*` (salvo `.example`) estén excluidos.
- Usa claves distintas en desarrollo, `staging` y `production`.

## Ejercicio propuesto

Crea `.dev.vars.example` con las claves vacías necesarias para un backend de contacto (`RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `ADMIN_TOKEN`) y verifica con `git status` que `.dev.vars` no sea rastreado.

## Resumen

Los secretos reales solo viven en `.dev.vars` (local ignorado en Git) y en `wrangler secret put` (producción cifrada), nunca en `wrangler.jsonc` ni en código fuente.

## Documentación oficial

- [Gestión de secretos en Workers](https://developers.cloudflare.com/workers/configuration/secrets/)
