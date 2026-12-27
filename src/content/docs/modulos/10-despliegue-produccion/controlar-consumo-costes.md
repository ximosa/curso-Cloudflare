---
title: Controlar consumo y costes
description: Aprende a monitorizar cuotas de Workers, D1, KV y R2, prevenir picos inesperados por bots o consultas caras y mantener costes predecibles.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 11
level: Avanzado
duration: 11 min
---

## Objetivos de aprendizaje

- Identificar los factores que disparan consumo en Workers, D1, KV y R2.
- Aplicar salvaguardas técnicas para mantener facturas bajas y predecibles.

## Explicación técnica

Aunque Cloudflare ofrece uno de los modelos de costes más competitivos del mercado (incluido *zero egress* en Workers y R2), un bucle infinito, un scraper sin bloqueo o una consulta D1 sin índice puede consumir millones de operaciones en pocas horas.

## Conceptos fundamentales

| Servicio | Riesgo típico de consumo | Mitigación principal |
| :-- | :-- | :-- |
| **Workers** | Tráfico de bots / sin caché | Static Assets + `Cache-Control` + WAF |
| **D1** | `SELECT` sin índice (*full scan*) | Índices compuestos + `LIMIT` máximo |
| **KV** | Escrituras frecuentes | Mover contadores/estado vivo a D1 o DO |
| **R2** | Subidas masivas o `list()` repetitivos | Rate limit + cuotas por usuario + índice en D1 |

## Ejemplo de código

Ejemplo de **presupuesto de paginación y caché** en un endpoint público de catálogo:

```ts title="src/routes/catalog.ts"
export async function listPublicProducts(request: Request, db: D1Database): Promise<Response> {
	const url = new URL(request.url);
	const rawLimit = Number.parseInt(url.searchParams.get('limit') ?? '20', 10);
	const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 30) : 20;

	const res = await db
		.prepare(
			'SELECT id, slug, name, price_cents FROM products WHERE active = 1 ORDER BY created_at DESC LIMIT ?'
		)
		.bind(limit)
		.all();

	return Response.json(
		{ data: res.results },
		{
			headers: {
				'Cache-Control': 'public, max-age=60, s-maxage=300',
			},
		}
	);
}
```

## Explicación del código

1. Acotar `limit` entre `1` y `30` fija un techo máximo de filas leídas por petición.
2. `s-maxage=300` absorbe picos de tráfico repetitivo sin tocar D1.

## Aplicación práctica

Revisa el panel de facturación y uso (*Billing / Usage*) una vez al mes y configura notificaciones de presupuesto o alertas por email si tu plan las ofrece.

## Errores habituales

- **Ejecutar `wrangler dev --remote` en pruebas de carga locales contra producción**.
- **Hacer `SELECT COUNT(*) FROM tabla_enorme` en cada recarga de página**.

## Buenas prácticas

- Prefiere páginas estáticas en Astro para tráfico SEO masivo.
- Añade rate limiting en todos los endpoints de escritura y APIs costosas.

## Ejercicio propuesto

Revisa un endpoint público que devuelva un listado y estima cuántas filas leídas en D1 generaría con 10.000 visitas al día con y sin `s-maxage=300`.

## Resumen

Controlar costes en Cloudflare Workers consiste en cachear lecturas públicas, indexar SQL, limitar paginación y frenar abuso con WAF y rate limiting.

## Documentación oficial

- [Precios de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/)
- [Precios de D1](https://developers.cloudflare.com/d1/platform/pricing/)
- [Precios de KV](https://developers.cloudflare.com/kv/platform/pricing/)
- [Precios de R2](https://developers.cloudflare.com/r2/pricing/)
