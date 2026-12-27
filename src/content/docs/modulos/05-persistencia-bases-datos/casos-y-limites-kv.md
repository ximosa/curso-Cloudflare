---
title: Casos de uso y limitaciones de Workers KV
description: Evalúa con criterio cuándo Workers KV brilla en producción y cuándo sus límites (escrituras por clave y consistencia eventual) exigen D1 o Durable Objects.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 4
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Reconocer los antipatrones más comunes al usar Workers KV.
- Aplicar estrategias de agrupación de claves para evitar límites de escritura.

## Explicación técnica

Workers KV está diseñado específicamente para **lecturas masivas y escrituras ocasionales**. Usarlo como si fuera una base de datos transaccional produce condiciones de carrera, pérdida silenciosa de actualizaciones y costes elevados.

## Conceptos fundamentales

**Dónde encaja muy bien KV:**
- Feature flags, configuración global, listas de mantenimiento.
- Redirecciones y mappings de dominios personalizados.
- Caché de JSON serializado generado a partir de D1 o APIs externas.
- Tokens de sesión de solo lectura con TTL (si no necesitas revocación global instantánea en <1 segundo).

**Dónde NO debes usar KV:**
- Contadores atómicos (likes, visitas exactas, rate limits estrictos).
- Transacciones bancarias, reservas de stock o inventario.
- Datos relacionales que requieran `JOIN`, `ORDER BY` complejo o filtros dinámicos.
- Claves que se actualicen más de 1 vez por segundo.

## Ejemplo de código

Ejemplo de **patrón caché read-through** combinando KV (caché rápida) y D1 (fuente de verdad):

```ts title="src/services/catalog-cache.ts"
export async function getPublicCategories(env: {
	DB: D1Database;
	APP_CACHE: KVNamespace;
}) {
	const cacheKey = 'catalog:categories:v1';

	const cached = await env.APP_CACHE.get<Array<{ id: number; name: string }>>(
		cacheKey,
		'json'
	);
	if (cached) {
		return cached;
	}

	const { results } = await env.DB.prepare(
		'SELECT id, name FROM categories ORDER BY name ASC'
	).all<{ id: number; name: string }>();

	await env.APP_CACHE.put(cacheKey, JSON.stringify(results), {
		expirationTtl: 600,
	});

	return results;
}
```

## Explicación del código

1. D1 sigue siendo la fuente de verdad transaccional.
2. KV actúa únicamente como caché temporal de 10 minutos (`expirationTtl: 600`) para absorber picos de lectura sin repetir la consulta SQL.

## Aplicación práctica

Si una tabla de configuración rara vez cambia pero se lee en cada visita, este patrón reduce drásticamente el consumo de filas leídas en D1.

## Errores habituales

- **Implementar `const n = Number(await kv.get('hits')); await kv.put('hits', String(n + 1));`**: dos peticiones simultáneas leerán el mismo valor y perderán incrementos.

## Buenas prácticas

- Incluye versión en la clave de caché (`v1`) para poder invalidar fácilmente al cambiar el formato JSON.
- Respeta los límites documentados (tamaño de valor, escrituras por segundo en una misma clave).

## Ejercicio propuesto

Revisa qué datos de un blog o catálogo podrían vivir con seguridad en KV como caché read-through y qué datos deben permanecer siempre en D1.

## Resumen

KV es una herramienta excelente para lecturas globales frecuentes y caché de datos no críticos en consistencia instantánea. Para relaciones, consultas SQL o estado transaccional, usa D1 o Durable Objects.

## Documentación oficial

- [Límites de Workers KV](https://developers.cloudflare.com/kv/platform/limits/)
