---
title: Respuestas JSON consistentes
description: Estandariza las respuestas JSON de éxito, colección y error en tu API REST de Cloudflare Workers para simplificar la integración del frontend.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 7
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Establecer un contrato JSON uniforme para respuestas de recurso único, listado y error.
- Usar helpers compartidos con `Content-Type` y `Cache-Control` apropiados.
- Evitar exponer campos sensibles internos (hashes de contraseña, tokens o IDs internos innecesarios).

## Explicación técnica

Cuando distintos endpoints devuelven formatos incompatibles (uno devuelve un array crudo, otro `{ items }`, otro `{ message }` y otro `{ error }`), el frontend acumula condicionales innecesarios. Un contrato pequeño y consistente ahorra tiempo a todo el equipo.

## Conceptos fundamentales

Tres formatos estándar bastan para casi cualquier API:
- **Recurso único**: `{ "data": { ... } }`
- **Colección paginada**: `{ "data": [ ... ], "pagination": { "page": 1, "limit": 20, "total": 140 } }`
- **Error**: `{ "error": { "code": "NOT_FOUND", "message": "Recurso no encontrado", "requestId": "..." } }`

## Ejemplo de código

```ts title="src/lib/responses.ts"
export function ok<T>(data: T, headers: HeadersInit = {}): Response {
	return Response.json({ data }, { status: 200, headers });
}

export function created<T>(data: T, location?: string): Response {
	const headers = new Headers();
	if (location) headers.set('Location', location);
	return Response.json({ data }, { status: 201, headers });
}

export function list<T>(
	items: T[],
	pagination: { page: number; limit: number; total?: number }
): Response {
	return Response.json({ data: items, pagination }, { status: 200 });
}

export function noContent(): Response {
	return new Response(null, { status: 204 });
}
```

Función de mapeo (*DTO*) para ocultar campos internos antes de serializar:

```ts title="src/mappers/user.mapper.ts"
interface DbUserRow {
	id: string;
	name: string;
	email: string;
	password_hash: string;
	created_at: string;
}

export function toPublicUser(row: DbUserRow) {
	return {
		id: row.id,
		name: row.name,
		email: row.email,
		createdAt: row.created_at,
	};
}
```

## Explicación del código

1. `ok`, `created`, `list`, `noContent`: garantizan uniformidad en todos los endpoints con cero repetición.
2. `toPublicUser`: garantiza que `password_hash` nunca se filtre aunque la consulta SQL incluya la columna.

## Aplicación práctica

Aplica *mappers* explícitos en todas las entidades sensibles (usuarios, sesiones, claves API, pedidos).

## Errores habituales

- **Devolver directamente la fila de D1 en endpoints de usuario**: un cambio en el esquema puede exponer columnas privadas accidentalmente.
- **Olvidar que `BigInt` no es serializable por `JSON.stringify` / `Response.json()`**.

## Buenas prácticas

- Mantén convención consistente de nombres en JSON (`camelCase` o `snake_case`, no mezclados).
- Usa fechas en formato ISO 8601 UTC (`2026-12-27T10:00:00.000Z`).

## Ejercicio propuesto

Crea un helper `toPublicNote(row)` que transforme una fila de base de datos `{ id, user_id, title, body, updated_at, is_deleted }` en un objeto público limpio en `camelCase` omitiendo `is_deleted`.

## Resumen

Estandarizar tus respuestas con helpers (`ok`, `created`, `list`, `noContent`) y *mappers* explícitos protege campos sensibles y convierte tu API en un contrato predecible.

## Documentación oficial

- [Response.json() en Workers](https://developers.cloudflare.com/workers/runtime-apis/response/#responsejson)
