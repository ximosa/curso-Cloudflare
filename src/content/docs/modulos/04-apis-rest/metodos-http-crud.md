---
title: Métodos GET, POST, PUT, PATCH y DELETE
description: Aplica correctamente la semántica de GET, POST, PUT, PATCH y DELETE en operaciones CRUD dentro de una API REST en Cloudflare Workers.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 3
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Diferenciar con precisión el propósito de cada verbo HTTP en un CRUD.
- Comprender la diferencia real entre `PUT` (reemplazo completo) y `PATCH` (actualización parcial).
- Aplicar idempotencia y códigos de respuesta correctos en cada operación.

## Explicación técnica

Respetar la semántica HTTP hace que los navegadores, proxies, cachés y clientes API se comporten de forma predecible.

| Método | Propósito | Idempotente | Seguro (solo lectura) | Respuesta típica |
| :-- | :-- | :--: | :--: | :--: |
| `GET` | Leer colección o recurso | Sí | Sí | `200 OK` |
| `POST` | Crear nuevo recurso | No | No | `201 Created` |
| `PUT` | Reemplazar recurso completo | Sí | No | `200 OK` |
| `PATCH` | Actualizar campos parciales | Normalmente | No | `200 OK` |
| `DELETE` | Eliminar recurso | Sí | No | `204 No Content` |

## Conceptos fundamentales

- **Idempotencia**: repetir la misma petición 2 o 10 veces produce el mismo estado final en el servidor (`PUT`, `DELETE`, `GET`).
- **Seguridad (*safe*)**: un método `GET` nunca debe crear, modificar ni borrar datos.
- **Cabecera `Location`**: al responder `201 Created` en un `POST`, resulta buena práctica incluir la URL del recurso recién creado.

## Ejemplo de código

```ts title="src/routes/articles.ts"
interface Article {
	id: string;
	title: string;
	summary: string;
	published: boolean;
}

const store = new Map<string, Article>();

export async function createArticle(request: Request): Promise<Response> {
	const body = (await request.json()) as Partial<Article>;
	const id = crypto.randomUUID();
	const article: Article = {
		id,
		title: String(body.title ?? '').trim(),
		summary: String(body.summary ?? '').trim(),
		published: Boolean(body.published),
	};
	store.set(id, article);

	return Response.json(
		{ data: article },
		{ status: 201, headers: { Location: `/api/articles/${id}` } }
	);
}

export async function replaceArticle(request: Request, id: string): Promise<Response> {
	if (!store.has(id)) {
		return Response.json({ error: 'Artículo no encontrado' }, { status: 404 });
	}
	const body = (await request.json()) as Partial<Article>;
	const replaced: Article = {
		id,
		title: String(body.title ?? '').trim(),
		summary: String(body.summary ?? '').trim(),
		published: Boolean(body.published),
	};
	store.set(id, replaced);
	return Response.json({ data: replaced });
}

export async function patchArticle(request: Request, id: string): Promise<Response> {
	const current = store.get(id);
	if (!current) {
		return Response.json({ error: 'Artículo no encontrado' }, { status: 404 });
	}
	const body = (await request.json()) as Partial<Article>;
	const updated: Article = {
		...current,
		...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
		...(body.summary !== undefined ? { summary: String(body.summary).trim() } : {}),
		...(body.published !== undefined ? { published: Boolean(body.published) } : {}),
	};
	store.set(id, updated);
	return Response.json({ data: updated });
}

export function deleteArticle(id: string): Response {
	if (!store.delete(id)) {
		return Response.json({ error: 'Artículo no encontrado' }, { status: 404 });
	}
	return new Response(null, { status: 204 });
}
```

## Explicación del código

1. `createArticle`: genera un ID único con `crypto.randomUUID()`, devuelve `201` y cabecera `Location`.
2. `replaceArticle` (`PUT`): reconstruye el objeto entero con los campos recibidos.
3. `patchArticle` (`PATCH`): conserva los valores anteriores salvo los campos explícitamente enviados.
4. `deleteArticle`: devuelve `204 No Content` con cuerpo nulo cuando elimina el registro.

*(Nota: usamos `Map` únicamente como almacén pedagógico temporal; en el Módulo 05 sustituiremos esto por Cloudflare D1.)*

## Aplicación práctica

Aplica exactamente esta tabla de verbos y códigos en cualquier API REST para que frontends (Astro, React, móviles) y herramientas de terceros integren tus endpoints sin fricción.

## Errores habituales

- **Permitir que un `PATCH` sobrescriba el campo `id` o `role` desde el cuerpo JSON**: construye siempre una lista explícita de campos permitidos (*allowlist*).
- **Usar `GET /api/articles/123/delete`**: un crawler o precarga del navegador podría borrar datos.

## Buenas prácticas

- Devuelve `201` al crear, `200` al leer/actualizar y `204` al eliminar.
- Nunca confíes en `Object.assign(current, body)` sobre datos enviados por el usuario.

## Ejercicio propuesto

Prueba el ciclo completo con `curl`: crea un artículo (`POST`), reemplázalo (`PUT`), publica solo el campo `published: true` (`PATCH`) y bórralo (`DELETE`). Comprueba cada código HTTP devuelto.

## Resumen

Respetar `GET`, `POST`, `PUT`, `PATCH` y `DELETE` junto con sus códigos de respuesta e idempotencia hace que tu API REST sea clara, segura y estándar.

## Documentación oficial

- [Métodos de solicitud HTTP (MDN)](https://developer.mozilla.org/es/docs/Web/HTTP/Methods)
