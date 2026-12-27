---
title: Manejo de errores HTTP en APIs REST
description: Mapea errores de dominio y excepciones SQL de D1 (como UNIQUE constraint) a códigos HTTP precisos 400, 404, 409, 422 y 500.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 8
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Traducir errores de validación, dominio y restricciones SQLite/D1 a respuestas HTTP exactas.
- Evitar devolver `500 Internal Server Error` cuando el fallo es realmente un conflicto del cliente (`409`).
- Garantizar trazabilidad mediante `requestId`.

## Explicación técnica

En una API REST profesional, el cliente decide qué mostrar al usuario según el código de estado HTTP y el código estable de error (`error.code`). Por ejemplo, si un usuario intenta registrarse con un email ya existente, D1 lanzará un error `UNIQUE constraint failed` que tu API debe convertir en `409 Conflict`.

## Conceptos fundamentales

- **`400` / `422`**: error de sintaxis o reglas de validación en la entrada.
- **`401` / `403`**: ausencia de autenticación o falta de permisos.
- **`404`**: recurso no encontrado.
- **`409`**: conflicto con el estado actual (duplicados, stock agotado, estado inválido).
- **`429`**: límite de peticiones excedido.

## Ejemplo de código

```ts title="src/lib/http-errors.ts"
import { AppError } from './errors';

export function mapDatabaseError(error: unknown): AppError | null {
	const message = error instanceof Error ? error.message : String(error);

	if (message.includes('UNIQUE constraint failed')) {
		return new AppError(
			'Ya existe un registro con ese valor único.',
			409,
			'RESOURCE_CONFLICT'
		);
	}

	if (message.includes('FOREIGN KEY constraint failed')) {
		return new AppError(
			'El recurso relacionado no existe o está en uso.',
			409,
			'INVALID_REFERENCE'
		);
	}

	if (message.includes('CHECK constraint failed')) {
		return new AppError(
			'Los datos no cumplen las reglas de integridad.',
			400,
			'CONSTRAINT_VIOLATION'
		);
	}

	return null;
}
```

Uso en el handler global:

```ts title="src/lib/error-boundary.ts"
import { handleError } from './errors';
import { mapDatabaseError } from './http-errors';

export function toHttpErrorResponse(error: unknown, requestId: string): Response {
	const mapped = mapDatabaseError(error);
	if (mapped) {
		return handleError(mapped, requestId);
	}
	return handleError(error, requestId);
}
```

## Explicación del código

1. `mapDatabaseError`: detecta mensajes específicos de SQLite/D1 sin exponer el mensaje crudo ni el nombre de la tabla al cliente.
2. Si el error no coincide con una restricción conocida, delega en `handleError` para registrar el detalle real y devolver `500`.

## Aplicación práctica

Aplica `toHttpErrorResponse(err, requestId)` en el `catch` global de `src/index.ts` para que ninguna ruta tenga que repetir lógica de traducción de errores.

## Errores habituales

- **Devolver `message` literal de SQLite al navegador**: revela nombres de tablas, columnas y restricciones internas.
- **Capturar un error `404` y devolver `200` con `{ data: null }`**: dificulta la gestión automática de errores en `fetch` y herramientas de monitorización.

## Buenas prácticas

- Documenta los códigos `error.code` de tu API en una tabla compartida con el equipo de frontend.
- Mantén mensajes de error claros y en el idioma del usuario final.

## Ejercicio propuesto

Amplía `mapDatabaseError` para manejar también `NOT NULL constraint failed` devolviendo `400 Bad Request` con código `MISSING_REQUIRED_FIELD`.

## Resumen

Traducir errores técnicos de base de datos y dominio a códigos HTTP exactos mejora la experiencia del frontend, la seguridad de la API y la calidad de tus alertas en producción.

## Documentación oficial

- [Errores y excepciones en Workers](https://developers.cloudflare.com/workers/observability/errors/)
- [Códigos de error de D1](https://developers.cloudflare.com/d1/observability/debug-d1/)
