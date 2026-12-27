---
title: Caché y optimización en Astro + Workers
description: Optimiza TTFB y reduce invocaciones con Static Assets, Cache-Control estratégico, stale-while-revalidate y caché selectiva en SSR.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 12
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Aplicar cabeceras `Cache-Control` adecuadas según el tipo de contenido (assets inmutables, HTML público, HTML privado, APIs).
- Reducir invocaciones al Worker y lecturas en D1 manteniendo contenido fresco.

## Explicación técnica

La optimización más rentable en Cloudflare Workers consiste en **no ejecutar el Worker ni consultar D1** cuando el contenido puede servirse directamente desde la caché edge o Static Assets.

## Conceptos fundamentales

| Recurso | `Cache-Control` recomendado |
| :-- | :-- |
| Assets con hash (`/_astro/*`) | `public, max-age=31536000, immutable` |
| Páginas públicas SSR poco cambiantes | `public, max-age=60, s-maxage=300, stale-while-revalidate=600` |
| Listados API públicos | `public, max-age=30, s-maxage=120` |
| Panel privado / respuestas con sesión | `private, no-store` |
| Endpoints de login / mutaciones | `no-store` |

## Ejemplo de código

En una página SSR pública de Astro puedes asignar la cabecera directamente en `Astro.response.headers`:

```astro title="src/pages/blog/[slug].astro"
---
import { env } from 'cloudflare:workers';

export const prerender = false;
const slug = Astro.params.slug ?? '';

const post = await env.DB.prepare(
	'SELECT title, body, updated_at FROM posts WHERE slug = ? AND published = 1'
)
	.bind(slug)
	.first<{ title: string; body: string; updated_at: string }>();

if (!post) {
	Astro.response.status = 404;
	Astro.response.headers.set('Cache-Control', 'public, max-age=30');
} else {
	Astro.response.headers.set(
		'Cache-Control',
		'public, max-age=60, s-maxage=600, stale-while-revalidate=3600'
	);
}
---

<main>
	{post ? (
		<article>
			<h1>{post.title}</h1>
			<p>{post.body}</p>
		</article>
	) : (
		<h1>Artículo no encontrado</h1>
	)}
</main>
```

## Explicación del código

1. `s-maxage=600`: permite que la caché compartida sirva el artículo durante 10 minutos sin repetir la consulta a D1.
2. `stale-while-revalidate=3600`: sirve contenido instantáneo mientras se actualiza en segundo plano.
3. Los `404` también llevan caché corta (`30s`) para absorber ráfagas de crawlers o enlaces rotos.

## Aplicación práctica

Combina `Cache-Control` en respuestas SSR con `prerender = true` en todas las páginas que no cambien entre despliegues.

## Errores habituales

- **Poner `public, s-maxage=600` en una página que muestra el nombre o correo del usuario autenticado**: otro usuario podría ver su HTML cacheado.

## Buenas prácticas

- Mide el efecto real usando la cabecera `Server-Timing` y las DevTools de red del navegador.
- Mantén imágenes optimizadas (WebP/AVIF) y JS mínimo en el cliente.

## Ejercicio propuesto

Añade cabeceras `Cache-Control` diferenciadas en un proyecto Astro con dos rutas: `/catalogo` (pública, `s-maxage=300`) y `/panel` (privada, `private, no-store`).

## Resumen

Una buena estrategia de caché en Astro + Workers combina assets con hash inmutables, páginas estáticas donde sea posible, `s-maxage` + `stale-while-revalidate` en SSR público y `private, no-store` estricto en datos de usuario.

## Documentación oficial

- [Caché HTTP en Cloudflare](https://developers.cloudflare.com/cache/)
- [Cache API en Workers](https://developers.cloudflare.com/workers/runtime-apis/cache/)
