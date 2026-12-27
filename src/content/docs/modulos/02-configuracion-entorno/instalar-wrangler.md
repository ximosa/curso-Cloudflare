---
title: Instalar Wrangler
description: Instala Wrangler como dependencia de desarrollo local en tu proyecto, autentica tu sesión y evita problemas de versiones globales.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 3
level: Inicial
duration: 10 min
---

## Objetivos de aprendizaje

- Instalar Wrangler de forma local en un proyecto con npm.
- Entender por qué se recomienda instalación local frente a instalación global.
- Autenticar Wrangler y comprobar que todo funciona correctamente.

## Explicación técnica

Wrangler es la CLI oficial de Cloudflare para crear, probar, configurar, inspeccionar y desplegar Workers y recursos asociados (D1, KV, R2, Durable Objects, colas y secretos). Instalarla en `devDependencies` asegura que todos los miembros del equipo y tu pipeline CI/CD utilicen exactamente la misma versión.

## Conceptos fundamentales

- **Instalación local (`--save-dev`)**: guarda Wrangler en `package.json` y se ejecuta mediante `npx wrangler` o scripts npm (`npm run dev`).
- **Actualización controlada**: puedes actualizar Wrangler por proyecto sin romper proyectos antiguos en tu máquina.

## Ejemplo de código

```bash
# Instalación local como dependencia de desarrollo (recomendado)
npm install --save-dev wrangler@latest

# Comprobar la versión instalada
npx wrangler --version

# Iniciar sesión en Cloudflare desde el navegador
npx wrangler login

# Verificar cuenta autenticada
npx wrangler whoami

# Ver ayuda de todos los comandos disponibles
npx wrangler --help
```

## Explicación del código

1. `npm install --save-dev wrangler@latest`: instala la versión estable más reciente solo en este proyecto.
2. `npx wrangler`: ejecuta el binario instalado dentro de `node_modules/.bin/wrangler`.
3. `wrangler login`: guarda un token OAuth temporal en el directorio de configuración de tu usuario (no dentro del repositorio).

## Aplicación práctica

Añade tus comandos más frecuentes a los scripts de `package.json`:

```json title="package.json"
{
	"scripts": {
		"dev": "wrangler dev",
		"deploy": "wrangler deploy",
		"tail": "wrangler tail",
		"cf-typegen": "wrangler types"
	}
}
```

Así todo el equipo ejecuta `npm run dev` o `npm run tail` sin memorizar opciones largas.

## Errores habituales

- **Instalar `@cloudflare/wrangler` (paquete obsoleto v1)**: usa siempre el paquete `wrangler`.
- **Conflictos con instalación global antigua**: si `wrangler --version` devuelve una versión vieja, desinstálala con `npm uninstall -g wrangler` y usa `npx wrangler`.

## Buenas prácticas

- Mantén `wrangler` actualizado periódicamente para aprovechar mejoras en `workerd`, `wrangler.jsonc` y soporte de tipos.
- No compartas el token almacenado por `wrangler login`.

## Ejercicio propuesto

Instala `wrangler@latest` en tu carpeta de pruebas, ejecuta `npx wrangler --version`, autentica tu cuenta con `npx wrangler login` y comprueba el resultado con `npx wrangler whoami`.

## Resumen

Wrangler se instala localmente como `devDependency` usando el paquete `wrangler` (nunca el legacy `@cloudflare/wrangler`) y se ejecuta con `npx wrangler` o scripts de `package.json`.

## Documentación oficial

- [Instalar y actualizar Wrangler](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- [Referencia completa de comandos de Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/)
