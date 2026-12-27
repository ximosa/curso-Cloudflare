---
title: Introducción a Cloudflare D1
description: Conoce Cloudflare D1, la base de datos SQLite serverless nativa de Workers, sus ventajas, índices, transacciones batch y cuándo elegirla.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 5
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Entender qué es Cloudflare D1 y cómo se integra de forma nativa con Workers mediante SQLite.
- Conocer sus capacidades principales: consultas preparadas, `batch()`, migraciones y *Time Travel* (backups automáticos).

## Explicación técnica

**Cloudflare D1** es la base de datos relacional serverless de Cloudflare basada en **SQLite**. No requiere mantener servidores, pools de conexiones TCP ni gestionar credenciales de acceso: se vincula como `env.DB` en `wrangler.jsonc`.

## Conceptos fundamentales

- **Motor SQLite**: soporta tablas relacionales, claves foráneas, índices, `UNIQUE`, `CHECK`, triggers y CTEs.
- **Consultas preparadas (`.prepare().bind()`)**: protegen automáticamente contra inyección SQL.
- **Transacciones mediante `env.DB.batch([...])`**: ejecutan varias sentencias como una sola operación atómica.
- **Time Travel**: copias automáticas que permiten restaurar la base de datos a un punto anterior en el tiempo.

## Ejemplo de código

Ejemplo de lectura y escritura segura con `env.DB`:

```ts title="src/repositories/posts.repo.ts"
export interface Post {
	id: number;
	title: string;
	slug: string;
	published: number;
}

export async function listPublishedPosts(db: D1Database, limit = 20): Promise<Post[]> {
	const { results } = await db
		.prepare(
			'SELECT id, title, slug, published FROM posts WHERE published = 1 ORDER BY id DESC LIMIT ?'
		)
		.bind(limit)
		.all<Post>();

	return results;
}
```

## Explicación del código

1. `.prepare(...)`: define la sentencia SQL con marcadores posicionales `?`.
2. `.bind(limit)`: enlaza los parámetros de forma segura sin concatenar cadenas.
3. `.all<Post>()`: ejecuta la consulta y devuelve `{ results, success, meta }` con tipado TypeScript.

## Aplicación práctica

D1 cubre la mayoría de aplicaciones web y APIs REST: SaaS B2B/B2C, blogs dinámicos, formularios de contacto, apps de notas, sistemas de reservas y paneles administrativos.

## Errores habituales

- **Concatenar variables dentro de la cadena SQL**: riesgo grave de inyección SQL.
- **Olvidar que en SQLite no existe tipo `BOOLEAN` real**: se almacena como `INTEGER` (`0` o `1`).

## Buenas prácticas

- Activa restricciones `NOT NULL`, `UNIQUE` y `FOREIGN KEY` directamente en el esquema SQL.
- Crea índices para todas las columnas usadas en `WHERE`, `JOIN` u `ORDER BY`.

## Ejercicio propuesto

Repasa el esquema de tu aplicación ideal e identifica 3 tablas principales, sus claves primarias y los índices que necesitarías para evitar escaneos completos en D1.

## Resumen

Cloudflare D1 aporta SQL relacional completo basado en SQLite directamente dentro del ecosistema Workers, con bindings nativos, migraciones integradas y copias automáticas Time Travel.

## Documentación oficial

- [Documentación oficial de Cloudflare D1](https://developers.cloudflare.com/d1/)
- [API de cliente D1 en Workers](https://developers.cloudflare.com/d1/worker-api/)
