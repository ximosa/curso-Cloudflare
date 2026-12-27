---
title: Crear y consultar datos en Workers KV
description: Practica operaciones put, get, list y delete en Workers KV usando texto, JSON, TTL y metadatos desde Cloudflare Workers y Wrangler CLI.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 3
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Ejecutar `put`, `get`, `getWithMetadata`, `list` y `delete` desde un Worker.
- Almacenar y recuperar objetos JSON tipados en KV.
- Gestionar claves locales y remotas desde la CLI de Wrangler.

## Explicación técnica

La interfaz `KVNamespace` ofrece métodos asíncronos sencillos y expresivos. Al llamar `get(key, 'json')`, Workers parsea automáticamente el JSON y devuelve `null` si la clave no existe.

## Ejemplo de código

```ts title="src/index.ts"
export interface Env {
	APP_CONFIG: KVNamespace;
}

interface RedirectEntry {
	destination: string;
	permanent: boolean;
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		// Guardar una redirección: POST /api/redirects
		if (request.method === 'POST' && url.pathname === '/api/redirects') {
			const body = (await request.json()) as {
				slug: string;
				destination: string;
				permanent?: boolean;
			};

			const key = `redirect:${body.slug}`;
			const value: RedirectEntry = {
				destination: body.destination,
				permanent: Boolean(body.permanent),
			};

			await env.APP_CONFIG.put(key, JSON.stringify(value), {
				metadata: { updatedAt: new Date().toISOString() },
			});

			return Response.json({ ok: true, key, value }, { status: 201 });
		}

		// Listar redirecciones por prefijo: GET /api/redirects
		if (request.method === 'GET' && url.pathname === '/api/redirects') {
			const result = await env.APP_CONFIG.list({ prefix: 'redirect:', limit: 100 });
			return Response.json({
				keys: result.keys.map((k) => ({ name: k.name, metadata: k.metadata })),
				listComplete: result.list_complete,
			});
		}

		// Resolver redirección: GET /go/:slug
		if (request.method === 'GET' && url.pathname.startsWith('/go/')) {
			const slug = url.pathname.slice('/go/'.length);
			const entry = await env.APP_CONFIG.get<RedirectEntry>(`redirect:${slug}`, {
				type: 'json',
				cacheTtl: 300,
			});

			if (!entry) {
				return Response.json({ error: 'Enlace no encontrado' }, { status: 404 });
			}
			return Response.redirect(entry.destination, entry.permanent ? 301 : 302);
		}

		// Eliminar redirección: DELETE /api/redirects/:slug
		if (request.method === 'DELETE' && url.pathname.startsWith('/api/redirects/')) {
			const slug = url.pathname.slice('/api/redirects/'.length);
			await env.APP_CONFIG.delete(`redirect:${slug}`);
			return new Response(null, { status: 204 });
		}

		return Response.json({ error: 'No encontrado' }, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
```

Comandos útiles en terminal:

```bash
# Escribir una clave en local
npx wrangler kv key put --binding=APP_CONFIG "redirect:docs" '{"destination":"https://developers.cloudflare.com","permanent":false}' --local

# Leer una clave en remoto
npx wrangler kv key get --binding=APP_CONFIG "redirect:docs" --remote
```

## Explicación del código

1. `cacheTtl: 300`: mantiene en caché del nodo local la lectura KV durante 5 minutos para acelerar aún más `/go/:slug`.
2. `list({ prefix: 'redirect:' })`: devuelve únicamente claves bajo ese prefijo junto con sus metadatos pequeños.
3. `--local` / `--remote`: controla explícitamente si el comando de CLI afecta tu entorno local o producción.

## Aplicación práctica

Con menos de 60 líneas has creado un sistema global de redirecciones y enlaces cortos con latencia mínima en el edge.

## Errores habituales

- **Olvidar `JSON.stringify` al pasar un objeto a `put()`**: `put()` solo acepta `string`, `ArrayBuffer`, `ArrayBufferView` o `ReadableStream`.
- **Ignorar la paginación en `list()`**: si `result.list_complete` es `false`, usa `result.cursor` para leer la siguiente página.

## Buenas prácticas

- Usa `expirationTtl` cuando guardes datos de caché temporales para no acumular claves obsoletas.
- Valida `destination` antes de redirigir para evitar *open redirects* maliciosos (acepta solo `https://` o `http://`).

## Ejercicio propuesto

Añade una validación en `POST /api/redirects` para comprobar que `destination` es una URL válida con protocolo `https:` y añade un parámetro opcional `ttlSeconds` (>= 60) que se pase como `expirationTtl`.

## Resumen

La API de KV (`put`, `get`, `list`, `delete`) es minimalista y directa. Combinar prefijos de clave, `type: 'json'`, `cacheTtl` y `expirationTtl` cubre los patrones más frecuentes en producción.

## Documentación oficial

- [API de lectura y escritura de Workers KV](https://developers.cloudflare.com/kv/api/)
