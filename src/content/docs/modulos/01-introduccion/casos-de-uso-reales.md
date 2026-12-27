---
title: Casos de uso reales para desarrolladores web
description: "Explora casos de uso reales donde Cloudflare Workers aporta ventajas inmediatas: APIs REST, SSR, proxies seguros, webhooks y caché en el borde."
module: Introducción a Cloudflare Workers
moduleNumber: 1
moduleSlug: 01-introduccion
order: 4
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Identificar los escenarios reales más rentables para aplicar Cloudflare Workers en proyectos web.
- Comprender cómo resolver problemas habituales de frontend (CORS, claves secretas, redirecciones, formularios) con un Worker ligero.

## Explicación técnica

Cloudflare Workers no sirve únicamente para construir backends monolíticos; suele adoptarse de forma gradual para resolver problemas concretos de alto impacto y luego crecer hacia aplicaciones full-stack completas con D1, KV y R2.

## Conceptos fundamentales

Los seis patrones más extendidos en producción son:
1. **APIs REST y backends web**: CRUD con D1, validación y respuestas JSON rápidas.
2. **Proxy seguro (BFF – *Backend for Frontend*)**: oculta claves privadas de APIs externas (correo, pagos, analítica) para nunca exponerlas en el navegador.
3. **Webhooks y automatizaciones**: recibe eventos de Stripe, GitHub o formularios web y los persiste o reenvía.
4. **Renderizado SSR y sitios híbridos con Astro**: combina páginas estáticas cacheadas con endpoints dinámicos bajo un mismo dominio.
5. **Gestión de archivos y medios con R2**: subida validada, descarga con control de acceso y entrega de imágenes.
6. **Tareas programadas (*Cron Triggers*)**: limpieza de datos, sincronizaciones periódicas y generación de resúmenes sin `crontab`.

## Ejemplo de código

Un caso de uso muy común en el día a día: un **proxy seguro** que evita exponer una API key en el frontend y controla el acceso por dominio permitido.

```ts title="src/index.ts"
export interface Env {
	EXTERNAL_API_KEY: string;
	ALLOWED_ORIGIN: string;
}

export default {
	async fetch(request, env): Promise<Response> {
		const origin = request.headers.get('Origin');
		const allowOrigin = origin === env.ALLOWED_ORIGIN ? origin : env.ALLOWED_ORIGIN;

		if (request.method === 'OPTIONS') {
			return new Response(null, {
				status: 204,
				headers: {
					'Access-Control-Allow-Origin': allowOrigin,
					'Access-Control-Allow-Methods': 'GET, OPTIONS',
					'Access-Control-Allow-Headers': 'Content-Type',
				},
			});
		}

		const url = new URL(request.url);
		if (url.pathname !== '/api/clima') {
			return Response.json({ error: 'Endpoint no encontrado' }, { status: 404 });
		}

		const ciudad = url.searchParams.get('ciudad') ?? 'Madrid';

		const upstream = await fetch(
			`https://api.proveedor-ejemplo.com/v1/weather?q=${encodeURIComponent(ciudad)}`,
			{
				headers: {
					Authorization: `Bearer ${env.EXTERNAL_API_KEY}`,
				},
				cf: {
					cacheTtl: 300,
					cacheEverything: true,
				},
			}
		);

		const body = await upstream.text();

		return new Response(body, {
			status: upstream.status,
			headers: {
				'Content-Type': upstream.headers.get('Content-Type') ?? 'application/json',
				'Access-Control-Allow-Origin': allowOrigin,
				'Cache-Control': 'public, max-age=120',
			},
		});
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `env.EXTERNAL_API_KEY`: secreto configurado en Cloudflare (nunca incluido en el código fuente ni enviado al navegador).
2. `OPTIONS`: gestiona el *preflight* CORS antes de realizar la petición real.
3. `encodeURIComponent(ciudad)`: evita inyección de parámetros en la URL externa.
4. `cf: { cacheTtl: 300, cacheEverything: true }`: cachea la respuesta en el edge durante 5 minutos para ahorrar cuota en el proveedor externo y acelerar futuras consultas.

## Aplicación práctica

Este patrón reduce costes inmediatamente cuando un frontend estático (por ejemplo en Astro) necesita consumir servicios externos con límite de peticiones o clave privada.

## Errores habituales

- **Devolver `Access-Control-Allow-Origin: *` en APIs con cookies o datos privados**: restringe siempre el origen permitido.
- **No validar parámetros antes de reenviarlos**: un proxy abierto sin validación de ruta puede convertirse en un vector SSRF (*Server-Side Request Forgery*).

## Buenas prácticas

- Mantén una lista explícita de rutas permitidas dentro del proxy.
- Establece tiempos de caché acordes a la frescura del dato.
- Maneja fallos del proveedor externo con códigos adecuados (`502` / `504`).

## Ejercicio propuesto

Adapta el proxy anterior para que acepte una lista cerrada de ciudades permitidas (`['Madrid', 'Barcelona', 'Valencia', 'Sevilla']`) y devuelva `400 Bad Request` si el usuario envía cualquier otro valor.

## Resumen

Workers resuelve desde tareas pequeñas de alto valor (proxies, redirecciones, webhooks, formularios) hasta aplicaciones completas con base de datos, archivos y renderizado en servidor.

## Documentación oficial

- [Ejemplos oficiales de Cloudflare Workers](https://developers.cloudflare.com/workers/examples/)
- [Cron Triggers en Workers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
