---
title: Gestión de errores en Cloudflare Workers
description: Diseña un sistema centralizado de manejo de errores con clases AppError, respuestas JSON consistentes y logs seguros sin fugas de información.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 8
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Crear una jerarquía limpia de errores de dominio (`AppError`) asociada a códigos HTTP.
- Capturar excepciones en un único límite global en `src/index.ts`.
- Evitar filtrar stack traces, consultas SQL o datos internos al cliente.

## Explicación técnica

Si un Worker lanza una excepción no capturada, Cloudflare devuelve al usuario un error genérico `1101` en HTML en lugar de una respuesta JSON clara. Centralizar el manejo de errores permite que todos tus endpoints respondan siempre con un contrato uniforme y trazable.

## Conceptos fundamentales

- **Errores esperados (operacionales)**: validación (`400`), no autenticado (`401`), recurso inexistente (`404`), conflicto (`409`). Se devuelven al cliente con mensaje legible.
- **Errores inesperados (bugs/infraestructura)**: fallos de red o SQL no contemplados (`500`). Se registran con todo detalle en los logs del servidor y se responde un mensaje genérico junto con `requestId`.

## Ejemplo de código

```ts title="src/lib/errors.ts"
export class AppError extends Error {
	constructor(
		public readonly message: string,
		public readonly status: number,
		public readonly code: string
	) {
		super(message);
		this.name = 'AppError';
	}
}

export function handleError(error: unknown, requestId: string): Response {
	if (error instanceof AppError) {
		return Response.json(
			{
				error: {
					code: error.code,
					message: error.message,
					requestId,
				},
			},
			{ status: error.status }
		);
	}

	// Solo en logs del servidor, nunca en la respuesta HTTP
	console.error(
		JSON.stringify({
			level: 'error',
			requestId,
			error: error instanceof Error ? error.message : String(error),
			stack: error instanceof Error ? error.stack : undefined,
		})
	);

	return Response.json(
		{
			error: {
				code: 'INTERNAL_ERROR',
				message: 'Ha ocurrido un error interno. Inténtalo de nuevo más tarde.',
				requestId,
			},
		},
		{ status: 500 }
	);
}
```

Uso en el punto de entrada:

```ts title="src/index.ts"
import { AppError, handleError } from './lib/errors';

export default {
	async fetch(request: Request): Promise<Response> {
		const requestId = crypto.randomUUID();
		try {
			const url = new URL(request.url);
			if (url.pathname === '/api/usuarios') {
				const id = url.searchParams.get('id');
				if (!id) {
					throw new AppError('El parámetro id es obligatorio', 400, 'MISSING_ID');
				}
				return Response.json({ id, nombre: 'Ejemplo' });
			}
			throw new AppError('Ruta no encontrada', 404, 'NOT_FOUND');
		} catch (error) {
			return handleError(error, requestId);
		}
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `AppError`: transporta `status` y `code` junto con el mensaje amigable para el frontend.
2. `handleError`: separa limpiamente errores de negocio (`instanceof AppError`) de fallos imprevistos (`500`).
3. `requestId`: enlaza la respuesta que ve el usuario con la entrada exacta en `wrangler tail` o Workers Logs.

## Aplicación práctica

Cualquier servicio o repositorio puede hacer `throw new AppError('Email ya registrado', 409, 'EMAIL_TAKEN')` sin importar objetos `Response`.

## Errores habituales

- **Hacer `return Response.json({ error: String(err) }, { status: 500 })`**: puede filtrar nombres de tablas SQL, claves o rutas internas.
- **Usar bloques `catch {}` vacíos**: ocultan fallos silenciosos imposibles de depurar.

## Buenas prácticas

- Define códigos de error estables (`MISSING_ID`, `NOT_FOUND`, `UNAUTHORIZED`) para que el frontend pueda traducirlos o reaccionar de forma segura.
- Registra siempre `requestId` en respuestas `500`.

## Ejercicio propuesto

Añade un método estático `AppError.notFound(recurso: string)` y `AppError.unauthorized()` a la clase `AppError` y utilízalos en un Worker con dos rutas protegidas.

## Resumen

Una clase `AppError` y un `handleError` global eliminan los errores `1101` sin control, unifican las respuestas JSON de error y protegen la información interna en producción.

## Documentación oficial

- [Manejo de errores y códigos de excepción en Workers](https://developers.cloudflare.com/workers/observability/errors/)
