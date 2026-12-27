---
title: Documentación de endpoints REST
description: Documenta tus endpoints de Cloudflare Workers con contratos claros, ejemplos curl y especificaciones OpenAPI 3.1 fáciles de mantener.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 13
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Documentar cada endpoint con método, ruta, parámetros, cuerpo esperado, respuestas y códigos de error.
- Servir una especificación **OpenAPI 3.1** JSON directamente desde tu Worker (`/openapi.json`).
- Mantener la documentación sincronizada con el código real.

## Explicación técnica

Una API sin documentación obliga a leer el código fuente del backend para integrarla. Con una tabla clara o un archivo `openapi.json` versionado junto al Worker, cualquier desarrollador o herramienta (Postman, Bruno, generadores de tipos) puede probar y consumir tus endpoints en minutos.

## Conceptos fundamentales

Todo endpoint documentado debe especificar:
1. Método y ruta (`/api/v1/tasks/:id`).
2. Autenticación requerida (pública / Bearer / sesión).
3. Parámetros de ruta, query y cuerpo JSON.
4. Respuestas exitosas (`200`/`201`/`204`) con ejemplo real.
5. Respuestas de error habituales (`400`, `401`, `404`, `409`).

## Ejemplo de código

```ts title="src/routes/openapi.ts"
export function getOpenApiSpec(baseUrl: string) {
	return {
		openapi: '3.1.0',
		info: {
			title: 'Tasks API',
			version: '1.0.0',
			description: 'API REST de ejemplo en Cloudflare Workers.',
		},
		servers: [{ url: baseUrl }],
		paths: {
			'/api/v1/tasks': {
				get: {
					summary: 'Listar tareas',
					responses: {
						'200': {
							description: 'Colección paginada de tareas',
						},
					},
				},
				post: {
					summary: 'Crear una nueva tarea',
					requestBody: {
						required: true,
						content: {
							'application/json': {
								schema: {
									type: 'object',
									required: ['title'],
									properties: {
										title: { type: 'string', minLength: 2, maxLength: 120 },
									},
								},
							},
						},
					},
					responses: {
						'201': { description: 'Tarea creada' },
						'400': { description: 'Datos inválidos' },
					},
				},
			},
		},
	};
}
```

## Explicación del código

1. `servers: [{ url: baseUrl }]`: usa `new URL(request.url).origin` para que la spec funcione igual en local (`http://localhost:8787`) y en producción.
2. Servir el documento desde `/api/openapi.json` permite importarlo directamente en clientes HTTP sin mantener wikis desactualizadas.

## Aplicación práctica

Si usas **Hono** junto con `@hono/zod-openapi`, puedes generar la especificación OpenAPI automáticamente a partir de tus esquemas de validación Zod.

## Errores habituales

- **Documentar ejemplos desfasados que ya no coinciden con el código**.
- **Publicar `/openapi.json` exponiendo endpoints administrativos internos si tu API es privada**: protégelo o genera la spec solo para clientes autorizados.

## Buenas prácticas

- Incluye al menos un comando `curl` ejecutable por recurso en el `README.md` de tu API.
- Revisa que los códigos de error documentados coincidan con los emitidos por `AppError`.

## Ejercicio propuesto

Añade el endpoint `DELETE /api/v1/tasks/{id}` a `getOpenApiSpec` documentando las respuestas `204 No Content` y `404 Not Found`.

## Resumen

Documentar endpoints mediante contratos concisos, ejemplos `curl` y una especificación OpenAPI 3.1 acelera la integración del frontend y reduce errores entre equipos.

## Documentación oficial

- [Especificación OpenAPI 3.1](https://spec.openapis.org/oas/latest.html)
