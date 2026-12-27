---
title: Servir contenido desde R2
description: Compara las tres formas de servir objetos de R2 (Worker proxy, dominio público y URLs prefirmadas) con caché en el borde y soporte de rangos.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 10
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Elegir la estrategia óptima para servir archivos desde R2 según sean públicos o privados.
- Usar `caches.default` dentro del Worker para servir contenido frecuente desde caché edge.

## Explicación técnica

Existen tres vías principales para exponer archivos de R2:

| Método | Ideal para | Control de acceso | Caché CDN |
| :-- | :-- | :-- | :-- |
| **Dominio personalizado público en R2** | Assets públicos (imágenes de blog, kits de prensa) | Público | Automática en Cloudflare |
| **Worker con binding R2** | Archivos privados, cuotas, marcas de agua, APIs | Total (sesiones/roles) | Con `caches.default` |
| **URL prefirmada S3 (temporal)** | Descargas grandes puntuales o subidas directas | Temporal por firma | Limitada |

## Ejemplo de código

Servir un objeto público desde Worker utilizando **Cache API** (`caches.default`) para evitar repetir lecturas innecesarias a R2:

```ts title="src/routes/cached-media.ts"
export async function serveCachedObject(
	request: Request,
	bucket: R2Bucket,
	ctx: ExecutionContext,
	key: string
): Promise<Response> {
	const cache = caches.default;
	const cacheKey = new Request(request.url, { method: 'GET' });

	const cached = await cache.match(cacheKey);
	if (cached) {
		return cached;
	}

	const object = await bucket.get(key);
	if (!object) {
		return new Response('No encontrado', { status: 404 });
	}

	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set('ETag', object.httpEtag);
	headers.set('Cache-Control', 'public, max-age=86400');
	headers.set('X-Content-Type-Options', 'nosniff');

	const response = new Response(object.body, { headers });

	// Guardar en caché edge sin retrasar la respuesta al usuario
	ctx.waitUntil(cache.put(cacheKey, response.clone()));

	return response;
}
```

## Explicación del código

1. `cache.match(cacheKey)`: devuelve el objeto cacheado en el nodo local si ya fue solicitado recientemente.
2. `response.clone()`: necesario porque `cache.put()` y el retorno HTTP consumen el stream del cuerpo.
3. **Importante**: nunca uses `caches.default` con respuestas privadas de usuarios autenticados sin un diseño cuidadoso de aislamiento.

## Aplicación práctica

Para activos públicos de alto volumen (como portadas de artículos o imágenes de producto), conectar un dominio personalizado `cdn.tudominio.com` directamente al bucket R2 descarga completamente al Worker.

## Errores habituales

- **Cachear con `Cache-Control: public` un archivo privado descargado por un usuario autenticado**.
- **Olvidar `response.clone()` antes de `cache.put()`**: consume el stream y deja la respuesta vacía.

## Buenas prácticas

- Usa dominio personalizado para archivos públicos y Worker con autenticación para archivos privados.
- Añade `X-Content-Type-Options: nosniff` siempre.

## Ejercicio propuesto

Añade una cabecera de diagnóstico `X-Cache: HIT` o `X-Cache: MISS` en `serveCachedObject` (sin mutar la respuesta inmutable devuelta por `cache.match`).

## Resumen

Sirve archivos públicos directamente mediante dominio personalizado o `caches.default`, y usa Workers con binding R2 cuando necesites autorización, auditoría o transformación dinámica.

## Documentación oficial

- [Dominios públicos y acceso en R2](https://developers.cloudflare.com/r2/buckets/public-buckets/)
- [Cache API en Workers](https://developers.cloudflare.com/workers/runtime-apis/cache/)
