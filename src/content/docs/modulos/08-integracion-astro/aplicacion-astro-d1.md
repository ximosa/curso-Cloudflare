---
title: Crear una aplicación con Astro y D1
description: Conecta Astro con Cloudflare D1 declarando el binding en wrangler.jsonc, aplicando migraciones y ejecutando SSR más endpoints CRUD.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 8
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Declarar el binding D1 dentro de un proyecto Astro con `@astrojs/cloudflare`.
- Ejecutar migraciones locales y remotas y consultar datos tanto en `.astro` como en `/api/*`.

## Explicación técnica

En un proyecto Astro con `@astrojs/cloudflare`, la configuración de D1 en `wrangler.jsonc` es **exactamente la misma** que en un Worker independiente. La ventaja es que tanto las páginas SSR (`.astro`) como los endpoints (`src/pages/api/*.ts`) comparten los mismos bindings y repositorios.

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "astro-d1-app",
	"compatibility_date": "2026-12-25",
	"main": "@astrojs/cloudflare/entrypoints/server",
	"assets": { "directory": "./dist" },
	"compatibility_flags": ["nodejs_compat", "global_fetch_strictly_public"],
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "astro-notes-db",
			"database_id": "<DATABASE_ID>",
			"migrations_dir": "migrations"
		}
	]
}
```

```ts title="src/pages/api/notes.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async () => {
	const { results } = await env.DB.prepare(
		'SELECT id, title, updated_at FROM notes ORDER BY updated_at DESC LIMIT 50'
	).all();
	return Response.json({ data: results });
};

export const POST: APIRoute = async ({ request }) => {
	const body = (await request.json().catch(() => null)) as {
		title?: string;
		content?: string;
	} | null;

	const title = body?.title?.trim() ?? '';
	const content = body?.content?.trim() ?? '';
	if (title.length < 2) {
		return Response.json({ error: 'Título obligatorio' }, { status: 400 });
	}

	const id = crypto.randomUUID();
	const now = new Date().toISOString();
	await env.DB.prepare(
		'INSERT INTO notes (id, title, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)'
	)
		.bind(id, title, content, now, now)
		.run();

	return Response.json({ data: { id, title, content, updated_at: now } }, { status: 201 });
};
```

## Explicación del código

1. `migrations_dir: "migrations"` mantiene las migraciones SQL junto al proyecto Astro.
2. En el Proyecto 4 del Módulo 09 ampliaremos este patrón con interfaz completa de notas, edición, borrado y autenticación.

## Aplicación práctica

Flujo de comandos en desarrollo:

```bash
npx wrangler d1 migrations apply astro-notes-db --local
npx wrangler types
npm run dev
```

## Errores habituales

- **Ejecutar `npm run dev` esperando ver tablas que aún no has migrado con `migrations apply --local`**.

## Buenas prácticas

- Mantén las consultas SQL encapsuladas en `src/server/repositories/` para no dispersar SQL por tus archivos `.astro`.

## Ejercicio propuesto

Añade un endpoint `DELETE /api/notes/[id].ts` y un botón de eliminar en la página Astro que invoque `fetch('/api/notes/' + id, { method: 'DELETE' })`.

## Resumen

Astro + D1 ofrece una arquitectura full-stack extremadamente simple: un solo `wrangler.jsonc`, migraciones SQL versionadas, páginas SSR rápidas y endpoints REST tipados.

## Documentación oficial

- [Cloudflare D1 con Astro](https://developers.cloudflare.com/d1/get-started/)
- [Integración Astro + Cloudflare](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
