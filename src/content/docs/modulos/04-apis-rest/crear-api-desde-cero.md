---
title: Crear una API REST desde cero en Workers
description: Diseña y levanta una API REST limpia usando solo estándares web y Cloudflare Workers, sin frameworks pesados ni configuración innecesaria.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 1
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Crear la base funcional de una API REST sin dependencias externas en Cloudflare Workers.
- Comprender cuándo basta con un router nativo usando `URLPattern` y cuándo compensa usar Hono.
- Definir un contrato de respuestas JSON consistente desde el primer endpoint.

## Explicación técnica

Gracias a las APIs estándar de la web (`Request`, `Response`, `URL`, `URLPattern`), no necesitas instalar Express ni un framework pesado para construir una API REST rápida y mantenible en Cloudflare Workers. En proyectos medianos o grandes puedes incorporar un router ultraligero como **Hono**, pero entender primero cómo funciona el enrutamiento nativo te da control total sobre HTTP.

## Conceptos fundamentales

- **Recurso REST**: entidad modelada con sustantivos en plural (`/api/tareas`, `/api/productos`).
- **Contrato JSON uniforme**: todas las respuestas exitosas devuelven datos esperados y todos los errores comparten `{ error: { code, message } }`.
- **Stateless**: cada petición HTTP incluye toda la información necesaria (parámetros, cabeceras, credenciales) sin sesiones en memoria global.

## Ejemplo de código

```ts title="src/index.ts"
interface Task {
	id: string;
	title: string;
	done: boolean;
}

const initialTasks: Task[] = [
	{ id: '1', title: 'Configurar wrangler.jsonc', done: true },
	{ id: '2', title: 'Crear primer endpoint REST', done: false },
];

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		const path = url.pathname;

		if (request.method === 'GET' && path === '/api/health') {
			return Response.json({ status: 'ok', service: 'tasks-api' });
		}

		if (request.method === 'GET' && path === '/api/tasks') {
			return Response.json({ data: initialTasks, total: initialTasks.length });
		}

		return Response.json(
			{ error: { code: 'NOT_FOUND', message: 'Endpoint no encontrado' } },
			{ status: 404 }
		);
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `/api/health`: endpoint de diagnóstico ligero que facilita comprobar la disponibilidad del servicio.
2. `/api/tasks`: devuelve la colección envuelta en `{ data, total }`, un formato extensible para paginación futura sin romper clientes existentes.
3. Cualquier otra ruta recibe un `404` JSON coherente.

## Aplicación práctica

A lo largo de este módulo convertiremos esta API inicial en un servicio REST completo con todos los verbos HTTP, parámetros dinámicos, validación, middleware, CORS, autenticación por token y versionado.

## Errores habituales

- **Usar verbos en las URLs**: evita `/api/obtenerTareas` o `/api/borrarTarea`; usa `GET /api/tasks` y `DELETE /api/tasks/:id`.
- **Mezclar respuestas HTML y JSON en una misma API**: los clientes REST esperan JSON incluso en errores `404` y `500`.

## Buenas prácticas

- Define nombres de recursos en plural y minúsculas con guiones (`kebab-case`).
- Añade un endpoint `/health` o `/api/health` desde el inicio del proyecto.

## Ejercicio propuesto

Añade un endpoint `GET /api/tasks/pending` (antes de cualquier ruta dinámica) que devuelva únicamente las tareas con `done: false` y el campo `total`.

## Resumen

Una API REST en Workers parte de un diseño orientado a recursos, verbos HTTP semánticos y un contrato JSON uniforme, usando únicamente estándares web nativos.

## Documentación oficial

- [Referencia Request/Response en Workers](https://developers.cloudflare.com/workers/runtime-apis/request/)
- [Guía de APIs con Hono en Cloudflare Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/more-web-frameworks/hono/)
