---
title: Configuración de wrangler.jsonc
description: Aprende a configurar wrangler.jsonc correctamente con esquema JSON, compatibility_date, compatibility_flags, variables, rutas y bindings.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 6
level: Inicial
duration: 15 min
---

## Objetivos de aprendizaje

- Conocer la estructura vigente de `wrangler.jsonc` y sus ventajas frente al antiguo `wrangler.toml`.
- Entender qué controlan `compatibility_date` y `compatibility_flags`.
- Declarar variables públicas, observabilidad, bindings y entornos múltiples.

## Explicación técnica

Desde las versiones recientes de Wrangler, **`wrangler.jsonc`** (JSON con comentarios) es el formato recomendado de configuración para Cloudflare Workers. Soporta validación de esquema y autocompletado nativo en editores como VS Code gracias a la propiedad `$schema`.

*(En proyectos antiguos verás `wrangler.toml`. Ambos siguen siendo compatibles, pero toda nueva aplicación debería utilizar `wrangler.jsonc`.)*

## Conceptos fundamentales

| Propiedad | Propósito |
| :-- | :-- |
| `$schema` | Activa autocompletado y validación de errores en el editor |
| `name` | Nombre único del Worker en tu cuenta |
| `main` | Ruta al archivo de entrada (`src/index.ts`) |
| `compatibility_date` | Fija la versión de comportamiento del runtime `workerd` |
| `compatibility_flags` | Activa APIs opcionales (ej. `nodejs_compat`) |
| `observability` | Activa logs y métricas integradas en el panel de Cloudflare |
| `vars` | Variables de entorno **NO secretas** |
| `kv_namespaces`, `d1_databases`, `r2_buckets` | Bindings a servicios de datos y archivos |
| `env` | Configuración específica por entorno (`staging`, `production`) |

## Ejemplo de código

Ejemplo completo y comentado de `wrangler.jsonc` listo para un proyecto real:

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "mi-api-worker",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"compatibility_flags": ["nodejs_compat"],
	"observability": {
		"enabled": true
	},
	// Solo variables públicas o de configuración no sensibles
	"vars": {
		"APP_ENV": "development",
		"API_VERSION": "v1"
	},
	// Entorno adicional desplegable con: npx wrangler deploy --env production
	"env": {
		"production": {
			"name": "mi-api-worker-prod",
			"vars": {
				"APP_ENV": "production",
				"API_VERSION": "v1"
			}
		}
	}
}
```

## Explicación del código

1. `$schema`: apunta al esquema instalado localmente en `node_modules/wrangler/`, funcionando incluso sin conexión.
2. `compatibility_date`: protege tu aplicación frente a cambios incompatibles futuros del runtime; pon la fecha actual al crear el proyecto.
3. `compatibility_flags: ["nodejs_compat"]`: habilita utilidades estándar compatibles de Node.js (como `node:buffer` o `node:crypto`) cuando alguna dependencia las necesite.
4. `observability.enabled`: habilita el registro de logs persistentes en el panel de Workers.
5. `vars`: solo para valores públicos; **los secretos nunca van en `wrangler.jsonc`**.

## Aplicación práctica

Cada vez que añadas un nuevo binding o variable en `wrangler.jsonc`, ejecuta:

```bash
npx wrangler types
```

Esto actualiza `worker-configuration.d.ts` para que TypeScript reconozca automáticamente `env.APP_ENV` o cualquier binding de D1/KV/R2.

## Errores habituales

- **Guardar contraseñas o API keys dentro de `vars`**: todo lo que está en `wrangler.jsonc` queda en texto plano en tu repositorio Git. Usa `npx wrangler secret put`.
- **Dejar una `compatibility_date` de hace años al iniciar un proyecto**: puedes perder correcciones de seguridad y mejoras de APIs estándar.
- **No recordar que los bloques `env.<nombre>` no heredan automáticamente `vars` ni bindings**: conviene declararlos explícitamente en cada entorno.

## Buenas prácticas

- Mantén siempre `$schema` en la primera línea de `wrangler.jsonc`.
- Comenta las decisiones de configuración importantes (por qué se activó cierto flag).
- Valida los cambios con `npx wrangler types` y `npx wrangler deploy --dry-run`.

## Ejercicio propuesto

Crea un `wrangler.jsonc` para una API llamada `catalogo-api` que incluya: `compatibility_date` actual, `observability` activado, una variable pública `MAX_PAGE_SIZE: "50"` y dos entornos (`staging` y `production`).

## Resumen

`wrangler.jsonc` es la fuente única de verdad de tu Worker: define punto de entrada, compatibilidad del runtime, observabilidad, variables públicas, bindings y entornos con validación automática del editor.

## Documentación oficial

- [Configuración de Wrangler (wrangler.jsonc)](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Compatibility dates y flags](https://developers.cloudflare.com/workers/configuration/compatibility-dates/)
