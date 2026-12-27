---
title: Definir rutas y endpoints con URLPattern
description: Implementa un enrutador declarativo y sin dependencias en Cloudflare Workers usando la API estándar URLPattern para mapear métodos y rutas dinámicas.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 2
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Sustituir cadenas extensas de `if / else if` por una tabla declarativa de rutas.
- Utilizar la API estándar `URLPattern` soportada nativamente en `workerd`.
- Devolver `405 Method Not Allowed` con cabecera `Allow` cuando la ruta existe pero el método no.

## Explicación técnica

`URLPattern` es una Web API estándar que permite definir patrones tipo `/api/v1/users/:id` y extraer parámetros directamente con `.exec(request.url)`. Combinándola con una tabla de rutas, logras un router expresivo, rápido y de cero kilobytes externos.

## Conceptos fundamentales

- **`new URLPattern({ pathname })`**: compila el patrón una sola vez en ámbito global.
- **Orden de evaluación**: las rutas estáticas (`/api/users/me`) deben registrarse antes que las dinámicas (`/api/users/:id`).
- **Diferencia entre `404` y `405`**: si ninguna ruta coincide devuelve `404`; si la ruta coincide pero con otro método HTTP devuelve `405`.

## Ejemplo de código

```ts title="src/lib/router.ts"
export type RouteHandler<Env = unknown> = (
	request: Request,
	env: Env,
	params: Record<string, string>
) => Promise<Response> | Response;

interface Route<Env> {
	method: string;
	pattern: URLPattern;
	handler: RouteHandler<Env>;
}

export class Router<Env = unknown> {
	private routes: Route<Env>[] = [];

	add(method: string, pathname: string, handler: RouteHandler<Env>) {
		this.routes.push({
			method: method.toUpperCase(),
			pattern: new URLPattern({ pathname }),
			handler,
		});
		return this;
	}

	get(path: string, handler: RouteHandler<Env>) {
		return this.add('GET', path, handler);
	}

	post(path: string, handler: RouteHandler<Env>) {
		return this.add('POST', path, handler);
	}

	delete(path: string, handler: RouteHandler<Env>) {
		return this.add('DELETE', path, handler);
	}

	async handle(request: Request, env: Env): Promise<Response> {
		const allowedMethods = new Set<string>();

		for (const route of this.routes) {
			const match = route.pattern.exec(request.url);
			if (!match) continue;

			if (route.method === request.method) {
				const rawGroups = match.pathname.groups;
				const params: Record<string, string> = {};
				for (const [k, v] of Object.entries(rawGroups)) {
					if (v !== undefined) params[k] = decodeURIComponent(v);
				}
				return route.handler(request, env, params);
			}
			allowedMethods.add(route.method);
		}

		if (allowedMethods.size > 0) {
			return Response.json(
				{ error: { code: 'METHOD_NOT_ALLOWED', message: 'Método no permitido' } },
				{ status: 405, headers: { Allow: [...allowedMethods].join(', ') } }
			);
		}

		return Response.json(
			{ error: { code: 'NOT_FOUND', message: 'Ruta no encontrada' } },
			{ status: 404 }
		);
	}
}
```

## Explicación del código

1. `new URLPattern({ pathname })`: evita escribir expresiones regulares manuales frágiles.
2. `decodeURIComponent(v)`: decodifica caracteres especiales de URL (`%20`, acentos) en los parámetros extraídos.
3. `allowedMethods`: acumula los métodos soportados por esa ruta para construir correctamente la respuesta `405` y su cabecera `Allow`.

## Aplicación práctica

Registra tus rutas en un solo lugar en `src/index.ts`:

```ts title="src/index.ts"
import { Router } from './lib/router';

const router = new Router();
router.get('/api/users', () => Response.json({ users: [] }));
router.get('/api/users/:id', (_req, _env, params) => Response.json({ id: params.id }));

export default {
	fetch: (request: Request, env: unknown) => router.handle(request, env),
} satisfies ExportedHandler;
```

## Errores habituales

- **Declarar `/api/users/:id` antes de `/api/users/me`**: `me` se capturaría como si fuera un `id`.
- **Instanciar `new URLPattern` dentro de `fetch`**: compila las rutas una sola vez fuera del handler.

## Buenas prácticas

- Agrupa rutas por recurso y regístralas en ámbito global.
- Si tu API supera 25–30 endpoints o necesitas OpenAPI integrado, considera usar **Hono**.

## Ejercicio propuesto

Añade los métodos `put()` y `patch()` a la clase `Router` y registra una ruta `/api/notes/:id` que responda `405` cuando reciba un `POST` con cabecera `Allow: GET, PATCH, DELETE`.

## Resumen

`URLPattern` permite construir un enrutador declarativo, rápido y con soporte correcto de `404` y `405` sin añadir dependencias externas a tu Worker.

## Documentación oficial

- [URLPattern en MDN](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern)
