---
title: CORS en APIs de Cloudflare Workers
description: Configura correctamente CORS y preflight OPTIONS en Cloudflare Workers para conectar frontends en otro dominio sin bloquear peticiones legítimas ni abrir agujeros.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 10
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Entender por qué el navegador bloquea peticiones cross-origin y qué es una solicitud *preflight* (`OPTIONS`).
- Implementar un helper CORS seguro basado en lista explícita de orígenes permitidos.
- Manejar correctamente `Access-Control-Allow-Credentials` y `Vary: Origin`.

## Explicación técnica

CORS (*Cross-Origin Resource Sharing*) es un mecanismo de seguridad del **navegador**, no del servidor. Si tu frontend vive en `https://app.midominio.com` y tu Worker API en `https://api.midominio.com`, el navegador exigirá cabeceras CORS válidas antes de permitir que JavaScript lea la respuesta.

## Conceptos fundamentales

- **Preflight (`OPTIONS`)**: petición automática que el navegador envía antes de usar `POST`/`PUT`/`PATCH`/`DELETE` con JSON o cabeceras personalizadas como `Authorization`.
- **`Vary: Origin`**: imprescindible cuando devuelves dinámicamente el origen permitido para evitar que una caché entregue el header CORS de un dominio a otro.
- **Wildcard `*` incompatible con credenciales**: nunca puedes combinar `Access-Control-Allow-Origin: *` con `Access-Control-Allow-Credentials: true`.

## Ejemplo de código

```ts title="src/lib/cors.ts"
export function buildCorsHeaders(
	request: Request,
	allowedOrigins: string[]
): Headers {
	const headers = new Headers();
	const origin = request.headers.get('Origin');

	if (origin && allowedOrigins.includes(origin)) {
		headers.set('Access-Control-Allow-Origin', origin);
		headers.set('Access-Control-Allow-Credentials', 'true');
		headers.set('Vary', 'Origin');
	}

	headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
	headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
	headers.set('Access-Control-Max-Age', '86400');
	return headers;
}

export function handlePreflight(
	request: Request,
	allowedOrigins: string[]
): Response {
	const headers = buildCorsHeaders(request, allowedOrigins);
	return new Response(null, { status: 204, headers });
}

export function withCors(
	response: Response,
	request: Request,
	allowedOrigins: string[]
): Response {
	const corsHeaders = buildCorsHeaders(request, allowedOrigins);
	const out = new Response(response.body, response);
	corsHeaders.forEach((value, key) => {
		if (key.toLowerCase() === 'vary') {
			out.headers.append('Vary', value);
		} else {
			out.headers.set(key, value);
		}
	});
	return out;
}
```

## Explicación del código

1. `allowedOrigins.includes(origin)`: solo refleja el origen si está en tu lista explícita (por ejemplo `['https://app.midominio.com', 'http://localhost:4321']`).
2. `Access-Control-Max-Age: 86400`: cachea la respuesta `OPTIONS` durante 24 horas para ahorrar peticiones innecesarias.
3. `out.headers.append('Vary', 'Origin')`: evita sobrescribir otros valores `Vary` existentes (como `Accept-Encoding`).

## Aplicación práctica

En `wrangler.jsonc`, guarda los orígenes permitidos en una variable pública separada por comas (`ALLOWED_ORIGINS`) para cambiarlos fácilmente entre local, `staging` y `production`.

## Errores habituales

- **Reflejar ciegamente `request.headers.get('Origin')`**: equivale a permitir cualquier sitio malicioso con credenciales.
- **No incluir `withCors` en las respuestas de error (`400`/`401`/`500`)**: el navegador ocultará el error real tras un mensaje genérico de bloqueo CORS.

## Buenas prácticas

- Siempre que puedas, sirve tu frontend Astro y tu API bajo el **mismo dominio** (`/api/*`) para evitar preflights y simplificar cookies.
- Aplica CORS únicamente a rutas de API que lo necesiten.

## Ejercicio propuesto

Conecta el helper `withCors` a un middleware y pruébalo con `curl -i -X OPTIONS` enviando una vez un `Origin` permitido y otra vez `Origin: https://sitio-externo.com`. Verifica que solo el permitido recibe `Access-Control-Allow-Origin`.

## Resumen

Una implementación CORS correcta usa lista blanca de orígenes, responde `204` en `OPTIONS`, añade `Vary: Origin` y envuelve también las respuestas de error.

## Documentación oficial

- [Ejemplo oficial de CORS en Cloudflare Workers](https://developers.cloudflare.com/workers/examples/cors-header-proxy/)
- [CORS en MDN](https://developer.mozilla.org/es/docs/Web/HTTP/CORS)
