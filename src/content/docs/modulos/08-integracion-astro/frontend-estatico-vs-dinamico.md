---
title: Diferencias entre frontend estático y dinámico
description: Comprende cómo combinar prerenderizado estático (SSG) y renderizado bajo demanda (SSR) en Astro sobre Cloudflare Workers para optimizar velocidad y SEO.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 2
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Decidir por página si conviene SSG (prerenderizada en build) o SSR (renderizada en cada petición en el Worker).
- Combinar ambos modelos en un mismo proyecto Astro sin perder rendimiento.

## Explicación técnica

Astro permite controlar la estrategia de renderizado **por página o endpoint**. No tienes que elegir todo estático o todo dinámico: puedes servir documentación y portada como HTML estático puro (cero invocaciones al Worker) y ejecutar el Worker únicamente en `/panel`, `/notas` o `/api/*`.

## Conceptos fundamentales

| Aspecto | Estático (SSG) | Dinámico (SSR en Worker) |
| :-- | :-- | :-- |
| Cuándo se genera el HTML | Durante `npm run build` | En cada petición HTTP |
| Coste por visita | Muy bajo (Static Assets) | 1 invocación Worker (+ consultas D1/KV) |
| Datos personalizados por usuario | No (sin fetch cliente) | Sí, antes de enviar el HTML |
| Ideal para | Home, blog, temario, docs | Panel privado, notas, formularios, APIs |

## Ejemplo de código

```astro title="src/pages/acerca.astro"
---
// Esta página se compila una vez como HTML estático puro
export const prerender = true;
---
<html>
	<head><title>Acerca del proyecto</title></head>
	<body>
		<h1>Página estática ultrarrápida</h1>
	</body>
</html>
```

```astro title="src/pages/panel.astro"
---
// Se ejecuta dinámicamente en el Worker en cada petición
export const prerender = false;
const now = new Date().toISOString();
---
<html>
	<head><title>Panel dinámico</title></head>
	<body>
		<h1>Hora actual del servidor: {now}</h1>
	</body>
</html>
```

## Explicación del código

1. `export const prerender = true`: Astro genera el archivo `.html` dentro de `dist/` durante la compilación.
2. `export const prerender = false`: obliga a ejecutar la ruta dentro del Worker en cada petición entrante.

## Aplicación práctica

Aplica `output: 'static'` si el 90 % de tu web es pública y añade `export const prerender = false` solo en `/api/*` y `/panel/*`, o usa `output: 'server'` y marca con `prerender = true` las páginas de marketing y SEO.

## Errores habituales

- **Intentar leer cookies de sesión o `Astro.request.headers` en una página prerenderizada (`prerender = true`)**: en tiempo de build no existe ninguna petición de usuario.

## Buenas prácticas

- Prefiere estático por defecto para cualquier contenido que sea igual para todos los visitantes.

## Ejercicio propuesto

Marca claramente 3 rutas de una aplicación de notas con Astro (`/` portada, `/precios`, `/app/notas`, `/api/notes`) indicando el valor óptimo de `prerender` para cada una.

## Resumen

Astro sobre Cloudflare Workers te permite mezclar HTML estático de coste mínimo con páginas y endpoints SSR dinámicos exactamente donde lo necesitas.

## Documentación oficial

- [Renderizado bajo demanda en Astro](https://docs.astro.build/en/guides/on-demand-rendering/)
