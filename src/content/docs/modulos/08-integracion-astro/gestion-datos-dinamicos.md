---
title: Gestión de datos dinámicos en Astro y Workers
description: Combina renderizado inicial SSR con actualizaciones dinámicas ligeras en Astro mediante endpoints JSON, revalidación y manejo de estados.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 6
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Gestionar mutaciones (crear, filtrar, borrar) en Astro sin añadir necesariamente React o Vue cuando la interacción es sencilla.
- Sincronizar el estado visible del DOM con las respuestas reales del Worker.

## Explicación técnica

Para paneles sencillos o listas interactivas, Astro + TypeScript vanilla en `<script>` ofrece interactividad fluida con un bundle mínimo. Cuando el estado de la interfaz sea muy complejo (drag-and-drop, editores enriquecidos, gráficos en vivo), puedes incorporar una isla React/Preact/Svelte puntual.

## Ejemplo de código

Ejemplo de filtrado dinámico por estado contra `/api/notes?status=...`:

```ts title="src/scripts/notes-filter.ts"
interface NoteItem {
	id: string;
	title: string;
	updated_at: string;
}

export async function refreshNotesList(container: HTMLElement, query: string) {
	container.setAttribute('aria-busy', 'true');
	try {
		const url = new URL('/api/notes', window.location.origin);
		if (query.trim()) url.searchParams.set('q', query.trim());

		const res = await fetch(url);
		if (!res.ok) {
			container.textContent = 'No se pudieron cargar las notas.';
			return;
		}

		const payload = (await res.json()) as { data: NoteItem[] };
		if (payload.data.length === 0) {
			container.textContent = 'No hay notas que coincidan con tu búsqueda.';
			return;
		}

		container.replaceChildren(
			...payload.data.map((note) => {
				const li = document.createElement('li');
				const link = document.createElement('a');
				link.href = `/notas/${encodeURIComponent(note.id)}`;
				link.textContent = note.title;
				li.appendChild(link);
				return li;
			})
		);
	} finally {
		container.removeAttribute('aria-busy');
	}
}
```

## Explicación del código

1. `document.createElement` + `textContent`: evita usar `innerHTML` con datos de usuario, previniendo XSS por diseño.
2. `aria-busy`: mejora la accesibilidad mientras llegan los datos.

## Aplicación práctica

Renderiza los primeros 20 elementos directamente en el servidor Astro (SSR) para carga instantánea y usa `refreshNotesList` únicamente cuando el usuario escriba en el filtro.

## Errores habituales

- **Construir HTML dinámico con template strings e `innerHTML` usando títulos de usuario sin escapar**.

## Buenas prácticas

- Trata los estados de carga, vacío y error de forma explícita.

## Ejercicio propuesto

Añade un *debounce* de 250 ms sobre el evento `input` del buscador para evitar lanzar una petición a D1 en cada pulsación de tecla.

## Resumen

Combinar HTML inicial SSR con TypeScript cliente seguro (`textContent`, `replaceChildren`, `aria-busy`) mantiene tus aplicaciones Astro rápidas y ligeras sobre Workers.

## Documentación oficial

- [Scripts cliente en Astro](https://docs.astro.build/en/guides/client-side-scripts/)
