---
title: Crear un Worker como backend de Astro
description: Implementa endpoints API nativos en Astro (src/pages/api/*.ts) y comprende cómo acceder a los bindings de Cloudflare Workers desde el backend.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 3
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Crear rutas API REST dentro de `src/pages/api/` usando `APIRoute` de Astro.
- Acceder de forma segura a bindings de Cloudflare (`env.DB`, `env.MEDIA`, `env.CACHE`).

## Explicación técnica

En Astro, cualquier archivo `.ts` dentro de `src/pages/api/` se convierte en un endpoint HTTP real que exporta funciones con el nombre del verbo HTTP (`GET`, `POST`, `PATCH`, `DELETE`). Al desplegar con `@astrojs/cloudflare`, esos endpoints se ejecutan directamente sobre Cloudflare Workers con acceso nativo a tus bindings.

## Ejemplo de código

```ts title="src/pages/api/health.ts"
import type { APIRoute } from 'astro';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
	const url = new URL(request.url);
	return Response.json({
		status: 'ok',
		path: url.pathname,
		timestamp: new Date().toISOString(),
	});
};
```

Y accediendo a D1 desde una ruta dinámica (`src/pages/api/notes/[id].ts`):

```ts title="src/pages/api/notes/[id].ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
	const id = params.id;
	if (!id) {
		return Response.json({ error: 'ID requerido' }, { status: 400 });
	}

	const note = await env.DB.prepare('SELECT id, title, content FROM notes WHERE id = ?')
		.bind(id)
		.first();

	if (!note) {
		return Response.json({ error: 'Nota no encontrada' }, { status: 404 });
	}

	return Response.json({ data: note });
};
```

*(Nota: dependiendo de la versión exacta de `@astrojs/cloudflare`, también encontrarás ejemplos que usan `locals.runtime.env`; consulta la documentación oficial de tu versión instalada de `@astrojs/cloudflare` para mantener consistencia.)*

## Explicación del código

1. `export const GET: APIRoute`: recibe el contexto de Astro (`request`, `params`, `url`, `cookies`, `locals`).
2. `Response.json(...)`: utiliza el mismo estándar web que ya dominas en Workers independientes.

## Aplicación práctica

También puedes mantener tus servicios y repositorios en `src/server/services/` y `src/server/repositories/` para reutilizar exactamente el mismo código entre páginas `.astro` y endpoints `/api/*`.

## Errores habituales

- **Olvidar `export const prerender = false` en un endpoint `POST` cuando el proyecto usa `output: 'static'`**.

## Buenas prácticas

- Mantén los endpoints `/api/*.ts` delgados: valida la entrada, llama a un servicio y devuelve JSON.

## Ejercicio propuesto

Crea un endpoint `src/pages/api/echo.ts` que acepte `POST` JSON, valide que exista el campo `message` (mínimo 2 caracteres) y devuelva `200` con `{ echo: message }` o `400` si falla.

## Resumen

Los endpoints `src/pages/api/*.ts` de Astro usan los mismos objetos `Request` y `Response` que Cloudflare Workers y permiten construir un backend full-stack sin duplicar proyectos ni configurar CORS.

## Documentación oficial

- [Endpoints API en Astro](https://docs.astro.build/en/guides/endpoints/)
- [Runtime y bindings con @astrojs/cloudflare](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
