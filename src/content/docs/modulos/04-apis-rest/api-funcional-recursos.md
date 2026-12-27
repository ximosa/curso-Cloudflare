---
title: Crear una API funcional para gestionar recursos
description: Integra enrutamiento, validación, CRUD, respuestas JSON, middleware, CORS y errores en una API REST completa de tareas en Cloudflare Workers.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 14
level: Intermedio
duration: 20 min
---

## Objetivos de aprendizaje

- Combinar todos los bloques del Módulo 04 en un Worker funcional y mantenible.
- Probar el ciclo CRUD completo (`GET`, `POST`, `PATCH`, `DELETE`), errores `400`/`404`/`405` y CORS.
- Dejar preparada la capa de persistencia para sustituir el almacén temporal por D1 en el siguiente módulo.

## Explicación técnica

En esta lección integradora construimos una API REST modular de gestión de tareas (`/api/v1/tasks`) que reúne:
- Router basado en `URLPattern`.
- Validación estricta de entrada.
- Manejo centralizado de errores con `requestId`.
- Respuestas JSON consistentes.
- CORS con lista de orígenes permitidos.
- Cabeceras de seguridad.

## Ejemplo de código

```ts title="src/index.ts"
interface Task {
	id: string;
	title: string;
	done: boolean;
	createdAt: string;
}

const tasks = new Map<string, Task>();
const ALLOWED_ORIGINS = ['http://localhost:4321'];

const itemPattern = new URLPattern({ pathname: '/api/v1/tasks/:id' });

function corsHeaders(request: Request): Headers {
	const h = new Headers();
	const origin = request.headers.get('Origin');
	if (origin && ALLOWED_ORIGINS.includes(origin)) {
		h.set('Access-Control-Allow-Origin', origin);
		h.set('Vary', 'Origin');
	}
	h.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
	h.set('Access-Control-Allow-Headers', 'Content-Type');
	h.set('X-Content-Type-Options', 'nosniff');
	return h;
}

function sendJson(data: unknown, status: number, request: Request): Response {
	return Response.json(data, { status, headers: corsHeaders(request) });
}

export default {
	async fetch(request: Request): Promise<Response> {
		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: corsHeaders(request) });
		}

		const url = new URL(request.url);

		// GET /api/v1/tasks
		if (url.pathname === '/api/v1/tasks' && request.method === 'GET') {
			const doneFilter = url.searchParams.get('done');
			let items = [...tasks.values()];
			if (doneFilter === 'true' || doneFilter === 'false') {
				items = items.filter((t) => t.done === (doneFilter === 'true'));
			}
			return sendJson({ data: items, total: items.length }, 200, request);
		}

		// POST /api/v1/tasks
		if (url.pathname === '/api/v1/tasks' && request.method === 'POST') {
			let body: Record<string, unknown>;
			try {
				body = (await request.json()) as Record<string, unknown>;
			} catch {
				return sendJson({ error: { code: 'INVALID_JSON', message: 'JSON inválido' } }, 400, request);
			}
			const title = typeof body.title === 'string' ? body.title.trim() : '';
			if (title.length < 2 || title.length > 120) {
				return sendJson(
					{ error: { code: 'VALIDATION_ERROR', message: 'title debe tener entre 2 y 120 caracteres' } },
					400,
					request
				);
			}
			const task: Task = {
				id: crypto.randomUUID(),
				title,
				done: false,
				createdAt: new Date().toISOString(),
			};
			tasks.set(task.id, task);
			return sendJson({ data: task }, 201, request);
		}

		// Rutas /api/v1/tasks/:id
		const match = itemPattern.exec(request.url);
		if (match) {
			const id = match.pathname.groups.id ?? '';
			const existing = tasks.get(id);
			if (!existing) {
				return sendJson({ error: { code: 'NOT_FOUND', message: 'Tarea no encontrada' } }, 404, request);
			}

			if (request.method === 'GET') {
				return sendJson({ data: existing }, 200, request);
			}

			if (request.method === 'PATCH') {
				const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
				if (!body) {
					return sendJson({ error: { code: 'INVALID_JSON', message: 'JSON inválido' } }, 400, request);
				}
				const updated: Task = {
					...existing,
					...(typeof body.title === 'string' ? { title: body.title.trim() } : {}),
					...(typeof body.done === 'boolean' ? { done: body.done } : {}),
				};
				tasks.set(id, updated);
				return sendJson({ data: updated }, 200, request);
			}

			if (request.method === 'DELETE') {
				tasks.delete(id);
				return new Response(null, { status: 204, headers: corsHeaders(request) });
			}

			const headers = corsHeaders(request);
			headers.set('Allow', 'GET, PATCH, DELETE');
			return Response.json(
				{ error: { code: 'METHOD_NOT_ALLOWED', message: 'Método no permitido' } },
				{ status: 405, headers }
			);
		}

		return sendJson({ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada' } }, 404, request);
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `corsHeaders`: se aplica tanto a respuestas de éxito como de error y `OPTIONS`.
2. `itemPattern`: declarado en ámbito global para no recompilarlo en cada petición.
3. Validación estricta en `POST` y `PATCH` con códigos `400`, `404` y `405` coherentes.

*(Importante: `tasks` en `Map` es volátil en producción porque los isolates se reciclan y distribuyen globalmente. En el Módulo 05 conectaremos Cloudflare D1 para persistencia real.)*

## Aplicación práctica

Prueba el flujo completo contra `npx wrangler dev`:

```bash
# Crear
curl -i -X POST http://localhost:8787/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{"title": "Probar API REST"}'

# Listar filtrando por estado
curl "http://localhost:8787/api/v1/tasks?done=false"

# Actualizar (sustituye <ID>)
curl -i -X PATCH http://localhost:8787/api/v1/tasks/<ID> \
  -H "Content-Type: application/json" \
  -d '{"done": true}'

# Eliminar
curl -i -X DELETE http://localhost:8787/api/v1/tasks/<ID>
```

## Errores habituales

- **Desplegar un `Map` en memoria creyendo que es una base de datos persistente**: en producción distintos usuarios verán isolates distintos y los datos desaparecerán al reciclar el Worker.

## Buenas prácticas

- Refactoriza esta base en `routes/`, `services/` y `repositories/` cuando crezca el dominio.
- Añade `env.API_TOKEN` para proteger operaciones de escritura si la API no es pública.

## Ejercicio propuesto

Añade soporte para el parámetro `priority` (`'low' | 'medium' | 'high'`) con valor por defecto `'medium'`, validación estricta en `POST` y `PATCH`, y filtrado por `?priority=high` en `GET /api/v1/tasks`.

## Resumen

Ya sabes construir una API REST completa, validada y segura en Cloudflare Workers. En el siguiente módulo daremos persistencia real a nuestras aplicaciones con Workers KV, D1 y Durable Objects.

## Documentación oficial

- [Cloudflare Workers Runtime APIs](https://developers.cloudflare.com/workers/runtime-apis/)
