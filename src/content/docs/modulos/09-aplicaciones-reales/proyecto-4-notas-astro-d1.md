---
title: "Proyecto 4: Aplicación de notas con Astro, Workers y D1"
description: Desarrolla una aplicación web full-stack de notas con Astro SSR, endpoints API, Cloudflare D1 y edición interactiva segura sin frameworks extra.
module: Aplicaciones reales
moduleNumber: 9
moduleSlug: 09-aplicaciones-reales
order: 4
level: Avanzado
duration: 50 min
kind: proyecto
---

## Objetivos de aprendizaje

- Construir una aplicación full-stack completa con Astro y `@astrojs/cloudflare`.
- Combinar renderizado inicial SSR desde D1 con creación, edición y borrado desde el navegador.
- Aplicar escape automático y manipulación segura del DOM.

## Arquitectura del proyecto

```text
notas-astro-d1/
├── astro.config.mjs
├── wrangler.jsonc
├── migrations/
│   └── 0001_notes.sql
└── src/
    ├── pages/
    │   ├── index.astro
    │   └── api/
    │       ├── notes.ts
    │       └── notes/[id].ts
    └── server/
        └── notes.repo.ts
```

## Configuración y esquema

```js title="astro.config.mjs"
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
	output: 'server',
	adapter: cloudflare(),
});
```

```sql title="migrations/0001_notes.sql"
CREATE TABLE notes (
	id TEXT PRIMARY KEY,
	title TEXT NOT NULL,
	body TEXT NOT NULL,
	updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX idx_notes_updated ON notes (updated_at DESC);
```

## Código completo

```ts title="src/server/notes.repo.ts"
export interface Note {
	id: string;
	title: string;
	body: string;
	updated_at: string;
}

export async function listNotes(db: D1Database): Promise<Note[]> {
	const { results } = await db
		.prepare('SELECT id, title, body, updated_at FROM notes ORDER BY updated_at DESC LIMIT 100')
		.all<Note>();
	return results;
}

export async function createNote(db: D1Database, title: string, body: string): Promise<Note> {
	const id = crypto.randomUUID();
	const updated_at = new Date().toISOString();
	await db
		.prepare('INSERT INTO notes (id, title, body, updated_at) VALUES (?, ?, ?, ?)')
		.bind(id, title, body, updated_at)
		.run();
	return { id, title, body, updated_at };
}

export async function deleteNote(db: D1Database, id: string): Promise<boolean> {
	const res = await db.prepare('DELETE FROM notes WHERE id = ?').bind(id).run();
	return res.meta.changes > 0;
}
```

```ts title="src/pages/api/notes.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { createNote, listNotes } from '../../server/notes.repo';

export const prerender = false;

export const GET: APIRoute = async () => {
	const data = await listNotes(env.DB);
	return Response.json({ data });
};

export const POST: APIRoute = async ({ request }) => {
	const payload = (await request.json().catch(() => null)) as {
		title?: string;
		body?: string;
	} | null;

	const title = payload?.title?.trim() ?? '';
	const body = payload?.body?.trim() ?? '';

	if (title.length < 2 || title.length > 120 || body.length < 1 || body.length > 5000) {
		return Response.json({ error: 'Título (2–120) y contenido obligatorios' }, { status: 400 });
	}

	const note = await createNote(env.DB, title, body);
	return Response.json({ data: note }, { status: 201 });
};
```

```ts title="src/pages/api/notes/[id].ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { deleteNote } from '../../../server/notes.repo';

export const prerender = false;

export const DELETE: APIRoute = async ({ params }) => {
	const id = params.id ?? '';
	const removed = await deleteNote(env.DB, id);
	if (!removed) {
		return Response.json({ error: 'Nota no encontrada' }, { status: 404 });
	}
	return new Response(null, { status: 204 });
};
```

```astro title="src/pages/index.astro"
---
import { env } from 'cloudflare:workers';
import { listNotes } from '../server/notes.repo';

export const prerender = false;
const notes = await listNotes(env.DB);
---

<html lang="es">
	<head>
		<meta charset="utf-8" />
		<title>Notas con Astro y D1</title>
	</head>
	<body>
		<main style="max-width: 44rem; margin: 2rem auto; font-family: sans-serif;">
			<h1>Mis notas</h1>

			<form id="note-form">
				<input name="title" placeholder="Título" required minlength="2" maxlength="120" />
				<textarea name="body" placeholder="Escribe tu nota..." required maxlength="5000"></textarea>
				<button type="submit">Guardar nota</button>
			</form>

			<ul id="notes-list">
				{notes.map((note) => (
					<li data-id={note.id}>
						<h2>{note.title}</h2>
						<p>{note.body}</p>
						<button type="button" data-delete={note.id}>Eliminar</button>
					</li>
				))}
			</ul>
		</main>

		<script>
			const form = document.querySelector<HTMLFormElement>('#note-form');
			form?.addEventListener('submit', async (e) => {
				e.preventDefault();
				const fd = new FormData(form);
				const res = await fetch('/api/notes', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						title: fd.get('title'),
						body: fd.get('body'),
					}),
				});
				if (res.ok) {
					window.location.reload();
				}
			});

			document.addEventListener('click', async (e) => {
				const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-delete]');
				if (!btn) return;
				const id = btn.dataset.delete;
				if (!id) return;
				const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, { method: 'DELETE' });
				if (res.ok) {
					btn.closest('li')?.remove();
				}
			});
		</script>
	</body>
</html>
```

## Pruebas y despliegue

```bash
npx wrangler d1 migrations apply notes-db --local
npx astro build && npx wrangler dev

# Producción
npx wrangler d1 migrations apply notes-db --remote
npx astro build && npx wrangler deploy
```

## Errores habituales y ejercicio de ampliación

- Añade `PATCH /api/notes/[id].ts` y edición inline, además de vincular cada nota a `user_id` usando la autenticación del Proyecto 5.

## Resumen

Con solo tres archivos de servidor y una página Astro lograste una aplicación full-stack de notas con SSR, D1 y API REST desplegable en un único comando.

## Documentación oficial

- [Astro con Cloudflare Workers](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
