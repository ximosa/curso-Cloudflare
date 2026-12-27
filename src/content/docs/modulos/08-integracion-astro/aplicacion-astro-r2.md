---
title: Crear una aplicación con Astro y R2
description: Integra subida y visualización de imágenes/archivos en Astro usando Cloudflare R2 y endpoints streaming desde Workers.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 9
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Vincular un bucket R2 en un proyecto Astro desplegado en Workers.
- Subir archivos desde un componente Astro y servirlos mediante un endpoint `/media/[...key].ts` o `/img/[id].ts`.

## Explicación técnica

Declarar `r2_buckets` en el `wrangler.jsonc` de tu proyecto Astro expone el bucket en `env.MEDIA`, permitiendo crear galerías dinámicas, avatares de usuario o descargas privadas dentro del mismo sitio.

## Ejemplo de código

```ts title="src/pages/api/upload.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const form = await request.formData();
	const file = form.get('file');

	if (!(file instanceof File)) {
		return Response.json({ error: 'Archivo requerido' }, { status: 400 });
	}
	if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
		return Response.json({ error: 'Solo se admiten PNG, JPEG o WebP' }, { status: 415 });
	}
	if (file.size > 4 * 1024 * 1024) {
		return Response.json({ error: 'Máximo 4 MB' }, { status: 400 });
	}

	const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
	const id = `${crypto.randomUUID()}.${ext}`;

	await env.MEDIA.put(`uploads/${id}`, file.stream(), {
		httpMetadata: {
			contentType: file.type,
			cacheControl: 'public, max-age=31536000, immutable',
		},
	});

	return Response.json({ url: `/media/${id}` }, { status: 201 });
};
```

```ts title="src/pages/media/[id].ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) => {
	const id = params.id ?? '';
	if (!/^[0-9a-f-]+\.(png|jpg|webp)$/.test(id)) {
		return new Response('Inválido', { status: 400 });
	}

	const obj = await env.MEDIA.get(`uploads/${id}`, { onlyIf: request.headers });
	if (!obj) {
		return new Response('No encontrado', { status: 404 });
	}

	const headers = new Headers();
	obj.writeHttpMetadata(headers);
	headers.set('ETag', obj.httpEtag);
	headers.set('X-Content-Type-Options', 'nosniff');

	if (!('body' in obj) || obj.body === null) {
		return new Response(null, { status: 304, headers });
	}

	return new Response(obj.body, { headers });
};
```

## Explicación del código

1. `/api/upload` guarda el archivo con clave UUID inmutable y devuelve una ruta limpia `/media/<id>`.
2. `/media/[id]` valida estrictamente el formato del ID (impidiendo `../`), entrega el stream y soporta `304 Not Modified`.

## Aplicación práctica

Combina esta subida con la tabla `images` de D1 (Módulo 06) y el validador de *magic bytes* antes de usarla en producción.

## Errores habituales

- **No validar `params.id` antes de concatenarlo en `uploads/${id}`**.
- **Intentar usar `astro:assets` para optimizar dinámicamente archivos subidos por usuarios en tiempo de ejecución**.

## Buenas prácticas

- Sirve archivos estáticos del propio sitio desde `src/assets/` o `public/` y reserva R2 para archivos dinámicos subidos por usuarios.

## Ejercicio propuesto

Crea una página Astro `src/pages/galeria.astro` con un formulario de subida `accept="image/png,image/jpeg,image/webp"` que al terminar muestre inmediatamente la imagen recién subida usando `<img src={url} alt="..." />`.

## Resumen

Integrar Astro y R2 permite subir, validar y servir archivos multimedia por streaming desde el mismo proyecto sin costes de transferencia saliente.

## Documentación oficial

- [Cloudflare R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/)
