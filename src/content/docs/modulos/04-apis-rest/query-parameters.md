---
title: Query parameters, filtrado y paginación
description: Maneja query parameters de forma segura con URLSearchParams para implementar búsqueda, filtros, ordenación por lista blanca y paginación acotada.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 5
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Leer y tipar parámetros opcionales de `url.searchParams`.
- Implementar paginación acotada (`page`, `limit`, `offset`) que proteja tu base de datos D1.
- Prevenir inyección SQL en ordenación (`ORDER BY`) usando listas blancas (*allowlists*).

## Explicación técnica

Los *query parameters* (`?page=2&limit=20&sort=created_at&order=desc`) permiten filtrar, ordenar y paginar colecciones sin multiplicar el número de endpoints. A diferencia de los valores que van en `WHERE ?`, SQL **no permite parametrizar nombres de columna ni `ASC`/`DESC`**, por lo que debes mapearlos siempre con una lista cerrada.

## Conceptos fundamentales

- **Paginación con tope máximo**: nunca confíes en el `limit` enviado por el cliente; impón un máximo (por ejemplo `50` o `100`).
- **Allowlist de ordenación**: mapea el valor de query (`sort=precio`) a la columna real de la tabla (`price_cents`).

## Ejemplo de código

```ts title="src/lib/query.ts"
export interface ListQuery {
	page: number;
	limit: number;
	offset: number;
	search: string;
	sortColumn: string;
	sortDirection: 'ASC' | 'DESC';
}

const SORT_ALLOWLIST: Record<string, string> = {
	created_at: 'created_at',
	title: 'title',
	price: 'price_cents',
};

export function parseListQuery(searchParams: URLSearchParams): ListQuery {
	const rawPage = Number.parseInt(searchParams.get('page') ?? '1', 10);
	const rawLimit = Number.parseInt(searchParams.get('limit') ?? '20', 10);

	const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
	const limit = Number.isFinite(rawLimit)
		? Math.min(Math.max(rawLimit, 1), 50)
		: 20;

	const rawSort = searchParams.get('sort') ?? 'created_at';
	const sortColumn = SORT_ALLOWLIST[rawSort] ?? 'created_at';
	const sortDirection =
		searchParams.get('order')?.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

	const search = (searchParams.get('q') ?? '').trim().slice(0, 100);

	return {
		page,
		limit,
		offset: (page - 1) * limit,
		search,
		sortColumn,
		sortDirection,
	};
}
```

## Explicación del código

1. `SORT_ALLOWLIST`: aunque el atacante envíe `?sort=id;DROP TABLE users`, la salida segura siempre será `'created_at'`.
2. `Math.min(Math.max(rawLimit, 1), 50)`: garantiza respuestas rápidas y protege el consumo de filas leídas en D1.
3. `.slice(0, 100)`: acota búsquedas excesivamente largas.

## Aplicación práctica

Devuelve metadatos de paginación claros junto con el listado:

```json
{
	"data": [],
	"pagination": {
		"page": 1,
		"limit": 20,
		"hasNextPage": false
	}
}
```

## Errores habituales

- **Concatenar `searchParams.get('sort')` directamente en la consulta SQL**: vulnerabilidad crítica de inyección SQL.
- **No acotar `limit`**: permite descargar la tabla completa en una sola llamada HTTP.

## Buenas prácticas

- En tablas muy grandes, evalúa paginación por cursor (`WHERE id < ? LIMIT ?`) en lugar de `OFFSET` altos.
- Documenta claramente los valores permitidos de `sort` y `limit`.

## Ejercicio propuesto

Añade un filtro opcional `status` a `parseListQuery` que solo acepte `'draft'`, `'published'` o `'all'` (valor por defecto `'all'`).

## Resumen

Combinando `URLSearchParams` con rangos acotados y listas blancas explícitas para `ORDER BY` y filtros, obtienes listados flexibles, rápidos y seguros frente a abusos e inyección SQL.

## Documentación oficial

- [URLSearchParams en MDN](https://developer.mozilla.org/es/docs/Web/API/URLSearchParams)
