---
title: Parámetros de URL
description: Aprende a extraer, decodificar y validar parámetros dinámicos de ruta en Cloudflare Workers para evitar errores y entradas maliciosas.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 4
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Extraer parámetros dinámicos sencillos (`/users/:id`) y anidados (`/orgs/:orgId/projects/:projectId`).
- Validar formato de IDs (enteros, UUID, slugs) antes de consultar bases de datos o almacenamiento.
- Proteger tus rutas frente a secuencias peligrosas como `../`.

## Explicación técnica

Los parámetros de ruta (*path parameters*) identifican recursos concretos dentro de una URL REST. Aunque `URLPattern` los extrae cómodamente, todo parámetro que llega de Internet es una cadena **no confiable** que debe decodificarse y validarse.

## Conceptos fundamentales

- **ID numérico positivo**: `/^\d+$/` y rango entero seguro.
- **UUID v4**: `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`.
- **Slug seguro**: `/^[a-z0-9]+(?:-[a-z0-9]+)*$/`.

## Ejemplo de código

```ts title="src/lib/params.ts"
import { AppError } from './errors';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function requireUuid(value: string | undefined, name = 'id'): string {
	if (!value || !UUID_REGEX.test(value)) {
		throw new AppError(`El parámetro "${name}" no es un UUID válido.`, 400, 'INVALID_ID');
	}
	return value.toLowerCase();
}

export function requirePositiveInt(value: string | undefined, name = 'id'): number {
	if (!value || !/^\d+$/.test(value)) {
		throw new AppError(`El parámetro "${name}" debe ser un entero positivo.`, 400, 'INVALID_ID');
	}
	const parsed = Number.parseInt(value, 10);
	if (!Number.isSafeInteger(parsed) || parsed <= 0) {
		throw new AppError(`El parámetro "${name}" está fuera de rango.`, 400, 'INVALID_ID');
	}
	return parsed;
}

export function requireSlug(value: string | undefined, name = 'slug'): string {
	if (!value || value.length > 80 || !SLUG_REGEX.test(value)) {
		throw new AppError(`El parámetro "${name}" no es un slug válido.`, 400, 'INVALID_SLUG');
	}
	return value;
}
```

## Explicación del código

1. Validar antes de consultar D1/KV ahorra lecturas innecesarias frente a tráfico basura o escáneres automáticos.
2. Devolver `400 Bad Request` indica un formato incorrecto; `404 Not Found` se reserva para IDs con formato válido que no existen en la base de datos.

## Aplicación práctica

En endpoints anidados como `/api/orgs/:orgId/members/:memberId`, valida ambos parámetros y verifica en la consulta SQL que el miembro pertenece realmente a esa organización.

## Errores habituales

- **Usar parámetros de ruta directamente como claves de archivo en R2 sin sanitizar**: abre vulnerabilidades de *path traversal* (`../../otro-usuario/archivo`).
- **Hacer `Number('12abc')` o `parseInt('12abc', 10)` sin regex**: `parseInt` devuelve `12` silenciosamente en lugar de rechazar el valor.

## Buenas prácticas

- Normaliza UUIDs a minúsculas y slugs a `a-z0-9-`.
- Limita la longitud máxima de todo parámetro dinámico.

## Ejercicio propuesto

Implementa un validador `requireSafeFileKey(key: string)` que rechace claves vacías, mayores de 120 caracteres o que contengan `..`, barras iniciales `/` o caracteres de control.

## Resumen

Validar formato, tipo y longitud de los parámetros de ruta evita consultas innecesarias, bugs silenciosos y vulnerabilidades de path traversal.

## Documentación oficial

- [URLPattern API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/URLPattern)
