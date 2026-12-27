---
title: Instalar Node.js y configurar el proyecto
description: Prepara Node.js LTS, npm, estructura base de package.json y TypeScript estricto para trabajar cómodamente con Cloudflare Workers.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 2
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Instalar y verificar una versión LTS actual de Node.js y npm.
- Comprender por qué usamos Node.js localmente aunque el Worker se ejecute sobre `workerd`.
- Configurar `package.json` y `tsconfig.json` para desarrollo moderno en ESM y TypeScript.

## Explicación técnica

Aunque tus Cloudflare Workers en producción no corren sobre Node.js sino sobre **workerd** (V8 Isolates), necesitas Node.js en tu máquina local para ejecutar herramientas de desarrollo como **Wrangler**, el compilador de **TypeScript**, linters, frameworks como **Astro** y suites de pruebas.

## Conceptos fundamentales

- **Versión LTS**: versión con soporte a largo plazo (actualmente Node.js 20 o 22 LTS).
- **ES Modules (`"type": "module"`)**: formato estándar de importación/exportación (`import`/`export`) recomendado en proyectos nuevos de Workers.
- **Gestor de paquetes**: `npm` viene incluido con Node.js y garantiza reproducibilidad mediante `package-lock.json`.

## Ejemplo de código

Comprueba las versiones instaladas y crea la base del proyecto:

```bash
# Verifica Node.js y npm (se recomienda Node.js 20 LTS o superior)
node -v
npm -v

# Crea la carpeta del proyecto e inicializa package.json
mkdir mi-api-worker
cd mi-api-worker
npm init -y
```

Configuración limpia recomendada para `package.json` y `tsconfig.json`:

```json title="package.json"
{
	"name": "mi-api-worker",
	"version": "1.0.0",
	"private": true,
	"type": "module",
	"scripts": {
		"dev": "wrangler dev",
		"deploy": "wrangler deploy",
		"cf-typegen": "wrangler types",
		"typecheck": "tsc --noEmit"
	},
	"devDependencies": {
		"typescript": "^5.7.0",
		"wrangler": "^4.0.0"
	}
}
```

```json title="tsconfig.json"
{
	"compilerOptions": {
		"target": "ES2022",
		"lib": ["ES2022"],
		"module": "ES2022",
		"moduleResolution": "bundler",
		"types": ["./worker-configuration.d.ts"],
		"strict": true,
		"noEmit": true,
		"skipLibCheck": true,
		"isolatedModules": true
	},
	"include": ["src/**/*.ts", "worker-configuration.d.ts"]
}
```

## Explicación del código

1. `"type": "module"`: habilita módulos ES nativos en todo el proyecto.
2. `"cf-typegen": "wrangler types"`: genera `worker-configuration.d.ts` con los tipos exactos del runtime `workerd` y de tus bindings en `wrangler.jsonc`.
3. `"strict": true` y `"noEmit": true`: TypeScript valida tu código rigurosamente, mientras Wrangler (mediante `esbuild`) se encarga de empaquetar el código final.

## Aplicación práctica

Asegúrate de incluir en `.gitignore` las carpetas y archivos locales sensibles o generados:

```gitignore title=".gitignore"
node_modules/
dist/
.wrangler/
.dev.vars
.env
```

## Errores habituales

- **Usar Node.js antiguo (v16 o inferior)**: Wrangler requiere versiones modernas de Node.js LTS.
- **Subir `.dev.vars` o `.wrangler/` a Git**: `.dev.vars` contiene secretos locales y `.wrangler/` almacena el estado SQLite/KV local.

## Buenas prácticas

- Ejecuta `npm run typecheck` antes de cada despliegue.
- Regenera `worker-configuration.d.ts` cada vez que cambies un binding en `wrangler.jsonc`.

## Ejercicio propuesto

Crea una carpeta nueva en tu equipo, inicializa `package.json` con `"type": "module"`, configura el archivo `tsconfig.json` anterior y prepara tu `.gitignore` protegiendo `.dev.vars` y `.wrangler/`.

## Resumen

Node.js es tu herramienta de desarrollo local, mientras `workerd` es el motor de ejecución de Workers. Un `package.json` limpio con scripts de `dev`, `deploy`, `cf-typegen` y `typecheck` junto con TypeScript estricto sienta una base profesional.

## Documentación oficial

- [Requisitos e instalación de Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- [TypeScript en Cloudflare Workers](https://developers.cloudflare.com/workers/languages/typescript/)
