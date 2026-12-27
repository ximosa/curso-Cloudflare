---
title: Consumir APIs desde componentes Astro
description: Aprende a consumir datos desde el frontmatter SSR de Astro y desde scripts cliente sin exponer claves ni causar waterfalls de red.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 4
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Diferenciar cuándo llamar a una función de servicio directamente en SSR vs hacer `fetch` desde el navegador.
- Renderizar estados vacíos y errores de forma limpia en componentes `.astro`.

## Explicación técnica

En una página Astro renderizada en servidor (`prerender = false`), **no hagas `fetch('https://tu-dominio.com/api/notas')`** para hablar con tu propia API: llama directamente a la función de repositorio/servicio en el frontmatter. Así evitas un viaje de red redundante y una invocación adicional del Worker.

Reserva `fetch('/api/...')` en `<script>` cliente para acciones interactivas (filtrar sin recargar, crear, editar, borrar).

## Ejemplo de código

```astro title="src/pages/productos.astro"
---
import { env } from 'cloudflare:workers';

export const prerender = false;

interface Product {
	id: string;
	name: string;
	price_cents: number;
}

const { results: products } = await env.DB.prepare(
	'SELECT id, name, price_cents FROM products WHERE active = 1 ORDER BY name ASC LIMIT 50'
).all<Product>();
---

<main>
	<h1>Catálogo</h1>
	{products.length === 0 ? (
		<p>No hay productos disponibles en este momento.</p>
	) : (
		<ul>
			{products.map((product) => (
				<li>
					<span>{product.name}</span> — {(product.price_cents / 100).toFixed(2)} €
				</li>
			))}
		</ul>
	)}
</main>
```

## Explicación del código

1. La consulta D1 se ejecuta en el servidor antes de enviar el HTML: el contenido llega completo e indexable para buscadores (SEO).
2. Astro escapa automáticamente `{product.name}` en la plantilla, previniendo XSS.

## Aplicación práctica

Para consumir una API **externa** con clave privada desde Astro, realiza la llamada en el frontmatter SSR o a través de un endpoint `/api/*` del Worker para nunca filtrar la clave al navegador.

## Errores habituales

- **Llamar `fetch('/api/...')` relativo dentro del frontmatter SSR**: en servidor se requiere URL absoluta, y además es innecesario si puedes invocar la función de datos directamente.

## Buenas prácticas

- Incluye siempre `AbortSignal.timeout()` cuando el frontmatter consulte una API externa.
- Muestra un estado vacío legible si el listado devuelve 0 elementos.

## Ejercicio propuesto

Añade un bloque `try/catch` en el frontmatter de `src/pages/productos.astro` para mostrar un mensaje claro y registrar el error en consola si falla la consulta a la base de datos.

## Resumen

En el frontmatter SSR de Astro llama directamente a tus servicios o APIs externas con secretos protegidos; usa `fetch('/api/...')` en el cliente solo para interactividad posterior a la carga.

## Documentación oficial

- [Data Fetching en Astro](https://docs.astro.build/en/guides/data-fetching/)
