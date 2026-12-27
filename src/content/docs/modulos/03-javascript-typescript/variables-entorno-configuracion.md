---
title: Variables de entorno y configuración
description: Aprende a diferenciar variables públicas (vars) de secretos cifrados, tiparlos con wrangler types y gestionarlos por entorno en Cloudflare Workers.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 7
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Distinguir cuándo usar `vars` en `wrangler.jsonc` y cuándo usar secretos cifrados.
- Leer configuración desde `env` con tipado seguro en TypeScript.
- Gestionar valores distintos para desarrollo local, `staging` y `production`.

## Explicación técnica

En Cloudflare Workers toda la configuración llega a través del objeto `env` que recibe el handler `fetch(request, env, ctx)`. Existen dos fuentes principales:
- **Variables públicas (`vars`)**: cadenas JSON no sensibles versionadas en `wrangler.jsonc`.
- **Secretos**: valores cifrados en reposo en Cloudflare, configurados con `wrangler secret put` en remoto y con `.dev.vars` en local.

## Conceptos fundamentales

- **Nunca hardcodees valores dependientes del entorno** (URLs de frontend, claves API, límites de paginación o nombres de remitente).
- **Validación al leer**: comprueba que los valores obligatorios existen antes de usarlos para fallar rápido y con mensajes claros en los logs.

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"name": "mi-api",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"vars": {
		"APP_ENV": "development",
		"ALLOWED_ORIGIN": "http://localhost:4321",
		"DEFAULT_PAGE_SIZE": "20"
	}
}
```

```ts title="src/lib/config.ts"
export interface AppEnv {
	APP_ENV: string;
	ALLOWED_ORIGIN: string;
	DEFAULT_PAGE_SIZE: string;
	API_TOKEN: string; // secreto
}

export function getPageSize(env: AppEnv): number {
	const parsed = Number.parseInt(env.DEFAULT_PAGE_SIZE, 10);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		return 20;
	}
	return Math.min(parsed, 100);
}

export function requireSecret(value: string | undefined, name: string): string {
	if (!value || value.trim().length === 0) {
		throw new Error(`Falta configurar el secreto obligatorio: ${name}`);
	}
	return value;
}
```

## Explicación del código

1. `getPageSize(env)`: convierte de forma segura una variable de texto a número acotado (`1–100`).
2. `requireSecret(...)`: falla explícitamente con el nombre de la clave si olvidaste añadir el secreto en un entorno nuevo (sin imprimir el valor).

## Aplicación práctica

Para gestionar secretos en producción desde terminal:

```bash
# Subir un secreto de forma interactiva (no queda en el historial de comandos)
npx wrangler secret put API_TOKEN

# Listar nombres de secretos configurados (nunca muestra sus valores)
npx wrangler secret list

# Eliminar un secreto
npx wrangler secret delete API_TOKEN
```

## Errores habituales

- **Poner tokens de Resend, Stripe o claves JWT dentro de `vars` en `wrangler.jsonc`**: quedan expuestos en Git.
- **Usar `process.env` por inercia sin configurar compatibilidad**: en Workers es más limpio y explícito pasar `env` como parámetro.

## Buenas prácticas

- Mantén `.dev.vars.example` actualizado con todas las claves esperadas.
- Usa `npx wrangler types` para sincronizar `Env` con `wrangler.jsonc`.
- Configura secretos por separado en `staging` y `production` (`--env production`).

## Ejercicio propuesto

Añade una variable pública `MAX_UPLOAD_MB: "5"` en `wrangler.jsonc` y crea un helper `getMaxUploadBytes(env)` que devuelva el límite en bytes, con un fallback seguro si la variable no es un número válido.

## Resumen

En Workers la configuración se inyecta mediante `env`. Usa `vars` solo para configuración pública, `.dev.vars` para secretos locales y `wrangler secret put` para secretos cifrados en producción.

## Documentación oficial

- [Variables de entorno en Workers](https://developers.cloudflare.com/workers/configuration/environment-variables/)
- [Secretos en Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/secrets/)
