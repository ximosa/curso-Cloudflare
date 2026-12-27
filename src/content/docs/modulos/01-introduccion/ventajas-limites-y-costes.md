---
title: Ventajas, limitaciones y costes del ecosistema Cloudflare
description: Analiza con rigor las ventajas reales, límites técnicos de ejecución y modelo de costes de Cloudflare Workers, KV, D1 y R2.
module: Introducción a Cloudflare Workers
moduleNumber: 1
moduleSlug: 01-introduccion
order: 6
level: Inicial
duration: 14 min
---

## Objetivos de aprendizaje

- Evaluar con realismo tanto las fortalezas como las restricciones técnicas de Cloudflare Workers.
- Entender cómo se miden y facturan las peticiones, CPU, D1, KV y R2.
- Prevenir sorpresas en costes o límites antes de llevar una aplicación a producción.

## Explicación técnica

Adoptar una tecnología con criterio profesional exige conocer tanto lo que hace muy bien como lo que **no** está diseñada para hacer.

### Ventajas principales
- **Arranque casi instantáneo** gracias a V8 Isolates.
- **Operación mínima**: sin parches de sistema operativo, Dockerfiles complejos ni gestores de procesos.
- **Ecosistema integrado**: DNS, TLS, caché, Workers, D1, KV, R2 y protección DDoS bajo una sola cuenta.
- **Costes predecibles**: plan gratuito generoso para aprender y validar proyectos; plan de pago de entrada bajo para aplicaciones reales.
- **Sin cargos por ancho de banda saliente (*egress*)** en Workers y R2.

### Limitaciones técnicas relevantes
- **Tiempo de CPU por invocación acotado**: no es adecuado para renderizar vídeo, compilar binarios pesados o procesar archivos de varios gigabytes en memoria.
- **Memoria limitada por isolate** (128 MB habitualmente en el entorno estándar): conviene usar *Streams* para archivos grandes en lugar de cargarlos enteros en RAM.
- **Compatibilidad parcial con Node.js**: aunque `nodejs_compat` cubre la mayoría de utilidades habituales, los módulos que dependen de binarios nativos C/C++ no funcionan en `workerd`.
- **Consistencia eventual en KV**: no uses KV para contadores bancarios ni locks distribuidos.

## Conceptos fundamentales

Para dimensionar correctamente costes y límites, revisa siempre estas métricas:

| Servicio | Unidad principal de uso | Factor que suele disparar el consumo |
| :-- | :-- | :-- |
| **Workers** | Peticiones y milisegundos de CPU | Bucles sin caché o scrapers sin rate limit |
| **Workers KV** | Lecturas, escrituras y almacenamiento | Escrituras muy frecuentes sobre la misma clave |
| **Cloudflare D1** | Filas leídas, filas escritas y tamaño | Consultas `SELECT` sin índices (*full table scans*) |
| **Cloudflare R2** | Operaciones Clase A/B y GB almacenados | Subidas/listados repetitivos sin caché |

*(Verifica siempre las cuotas actualizadas en la página oficial de precios de cada producto, ya que Cloudflare actualiza límites y planes periódicamente.)*

## Ejemplo de código

Una buena práctica para controlar consumo en Workers y D1 es aplicar **paginación obligatoria** y **cabeceras de caché** en listados públicos:

```ts title="src/index.ts"
export interface Env {
	DB: D1Database;
}

export default {
	async fetch(request, env): Promise<Response> {
		const url = new URL(request.url);
		const limitParam = Number(url.searchParams.get('limit') ?? '20');
		const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 50) : 20;

		const { results } = await env.DB.prepare(
			'SELECT id, title, created_at FROM posts WHERE published = 1 ORDER BY created_at DESC LIMIT ?'
		)
			.bind(limit)
			.all();

		return Response.json(
			{ items: results },
			{
				headers: {
					'Cache-Control': 'public, max-age=60, s-maxage=300',
				},
			}
		);
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `Math.min(Math.max(limitParam, 1), 50)`: impide que un cliente solicite `?limit=1000000` y dispare las filas leídas en D1.
2. Selección explícita de columnas (`id, title, created_at`): evita transferir campos grandes como `body` si el listado no los necesita.
3. `s-maxage=300`: permite a la caché compartida servir el listado durante 5 minutos sin consultar D1 en cada visita.

## Aplicación práctica

Antes de lanzar un proyecto a producción, configura límites de uso en tus endpoints, añade índices SQL en D1 para cada cláusula `WHERE` / `ORDER BY` frecuente y activa la caché HTTP en contenido público.

## Errores habituales

- **Hacer `SELECT *` sin `LIMIT` en D1**: multiplica el número de filas leídas y degrada la latencia.
- **Leer en memoria archivos grandes desde R2 con `arrayBuffer()`**: usa `object.body` como stream directo hacia `new Response(object.body)`.
- **No contemplar un plan de salida (*vendor lock-in*)**: aislar la lógica de negocio del objeto `env` facilita migrar en el futuro si fuera necesario.

## Buenas prácticas

- Comprueba periódicamente el panel de métricas de Workers, D1, KV y R2.
- Protege los endpoints de escritura con validación y rate limiting desde el primer día.
- Usa estándares web siempre que sea posible para mantener el código portable.

## Ejercicio propuesto

Revisa una consulta SQL de un proyecto propio e identifica: qué columnas innecesarias podrías quitar, qué índice faltaría para evitar un escaneo completo de tabla y qué cabecera `Cache-Control` aplicarías.

## Resumen

Cloudflare Workers destaca por coste, velocidad de arranque y simplicidad operativa. Sus límites principales son CPU, memoria por isolate y ausencia de binarios nativos, todos manejables si se diseña con streams, índices SQL, caché HTTP y límites estrictos.

## Documentación oficial

- [Límites de la plataforma Workers](https://developers.cloudflare.com/workers/platform/limits/)
- [Precios oficiales de Workers](https://developers.cloudflare.com/workers/platform/pricing/)
- [Precios oficiales de D1](https://developers.cloudflare.com/d1/platform/pricing/)
- [Precios oficiales de R2](https://developers.cloudflare.com/r2/pricing/)
