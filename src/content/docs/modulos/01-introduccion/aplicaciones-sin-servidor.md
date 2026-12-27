---
title: Qué aplicaciones podemos construir sin administrar un servidor
description: Mapa práctico de aplicaciones web completas que puedes desarrollar y escalar con el ecosistema Cloudflare sin mantener infraestructura.
module: Introducción a Cloudflare Workers
moduleNumber: 1
moduleSlug: 01-introduccion
order: 5
level: Inicial
duration: 10 min
---

## Objetivos de aprendizaje

- Visualizar cómo se combinan Workers, KV, D1, R2, Durable Objects y Astro para construir sistemas completos.
- Reconocer la arquitectura recomendada para distintos tipos de producto web.

## Explicación técnica

Gracias a la integración nativa mediante *bindings*, un mismo Worker puede acceder a múltiples piezas de infraestructura sin gestionar cadenas de conexión, contraseñas de base de datos ni pools TCP.

| Tipo de aplicación | Piezas Cloudflare recomendadas | Qué se elimina |
| :-- | :-- | :-- |
| **Sitio corporativo con formulario** | Astro + Workers + D1 + API email externa | Servidor PHP/Node solo para el formulario |
| **API REST SaaS** | Workers + TypeScript + D1 + KV (caché/rate limit) | Balanceador, VPS, backups manuales |
| **Galería o gestor de documentos** | Workers + R2 + D1 (metadatos y permisos) | Costes de transferencia (*egress*) elevados |
| **Panel privado con usuarios** | Astro SSR + Workers + D1 + Cookies HttpOnly | Contenedor de sesiones y Redis externo |
| **Colaboración en tiempo real** | Workers + Durable Objects (WebSockets) | Cluster WebSocket con estado compartido |
| **Monitor o analizador web** | Workers + Cron Triggers + D1 | Servidores de workers en segundo plano |

## Conceptos fundamentales

- **Composable serverless**: eliges solo los bindings que necesita tu problema en lugar de desplegar un stack enorme desde el día uno.
- **Zero egress en R2**: Cloudflare R2 no cobra por ancho de banda saliente, lo que hace viables aplicaciones ricas en imágenes y descargas sin facturas impredecibles.
- **Static Assets integrados**: desde Wrangler v3/v4, un Worker puede servir directamente archivos estáticos (HTML, CSS, JS, imágenes) y ejecutar código dinámico solo en las rutas de API o SSR.

## Ejemplo de código

Ejemplo de configuración declarativa (`wrangler.jsonc`) que muestra cómo un solo proyecto conecta activos estáticos, base de datos SQL y bucket de archivos:

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "app-completa",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"assets": {
		"directory": "./public",
		"binding": "ASSETS"
	},
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "app-db",
			"database_id": "00000000-0000-0000-0000-000000000000"
		}
	],
	"r2_buckets": [
		{
			"binding": "FILES",
			"bucket_name": "app-files"
		}
	]
}
```

## Explicación del código

1. `assets`: sirve archivos estáticos desde `./public` sin necesidad de un bucket o CDN independiente.
2. `d1_databases`: expone la base de datos SQLite bajo `env.DB`.
3. `r2_buckets`: expone el almacenamiento de objetos bajo `env.FILES`.

## Aplicación práctica

A partir del Módulo 09 pondrás en práctica esta arquitectura construyendo 6 aplicaciones reales: API REST de recursos, formulario con D1 y correo, sistema de imágenes en R2, app de notas con Astro + D1, panel autenticado y analizador web técnico.

## Errores habituales

- **Sobre-arquitecturar el MVP**: no añadas Durable Objects o múltiples buckets si un único Worker con D1 resuelve perfectamente el problema inicial.
- **Duplicar servicios sin necesidad**: antes de añadir un Redis externo o un servidor de imágenes aparte, comprueba si KV o R2 cubren el requisito.

## Buenas prácticas

- Empieza con la combinación mínima de bindings (por ejemplo Worker + D1) y añade piezas conforme aparezca la necesidad real.
- Mantén toda la arquitectura documentada en `wrangler.jsonc` bajo control de versiones.

## Ejercicio propuesto

Elige una idea de aplicación web real (por ejemplo, un acortador de enlaces, un gestor de reservas o una biblioteca de recursos PDF) y escribe qué bindings declararía su `wrangler.jsonc` y por qué.

## Resumen

El ecosistema de Cloudflare permite construir desde utilidades ligeras hasta plataformas SaaS completas sin mantener servidores, combinando Workers con D1, KV, R2, Durable Objects y Astro mediante bindings declarativos.

## Documentación oficial

- [Arquitectura de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/)
- [Static Assets en Workers](https://developers.cloudflare.com/workers/static-assets/)
