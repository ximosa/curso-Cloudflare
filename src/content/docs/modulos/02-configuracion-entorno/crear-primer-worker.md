---
title: Crear nuestro primer Worker
description: Crea un proyecto real de Cloudflare Workers desde cero con create-cloudflare (C3), entiende los archivos generados y personaliza tu primera respuesta.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 5
level: Inicial
duration: 15 min
---

## Objetivos de aprendizaje

- Generar un proyecto moderno de Cloudflare Workers usando `create-cloudflare` (C3).
- Interpretar el propósito de cada archivo generado.
- Personalizar la respuesta de tu primer Worker con rutas dinámicas y formato JSON.

## Explicación técnica

La forma oficial y más rápida de iniciar un nuevo Worker es mediante **C3** (`npm create cloudflare@latest`), el generador oficial de Cloudflare. Configura automáticamente TypeScript, `wrangler.jsonc`, Vitest (opcional) y los scripts necesarios.

## Conceptos fundamentales

- **C3 (`create-cloudflare`)**: asistente interactivo que genera plantillas actualizadas (Hello World Worker, API, Astro, React, etc.).
- **Punto de entrada (`main`)**: archivo que exporta el objeto por defecto con el método `fetch` (normalmente `src/index.ts`).

## Ejemplo de código

Ejecuta el generador desde tu terminal:

```bash
npm create cloudflare@latest -- mi-primer-worker
```

Cuando el asistente pregunte:
- Tipo de aplicación: **Hello World example**
- Lenguaje: **TypeScript**
- Usar Git: **Yes**
- Desplegar ahora: **No** (primero lo probaremos en local)

Luego abre `src/index.ts` y sustituye su contenido por un Worker sencillo con dos rutas:

```ts title="src/index.ts"
export interface Env {
	APP_ENV?: string;
}

export default {
	async fetch(request, env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/') {
			return Response.json({
				mensaje: 'Bienvenido a mi primer Cloudflare Worker',
				entorno: env.APP_ENV ?? 'desarrollo',
				rutas: ['/health', '/saludo?nombre=Ana'],
			});
		}

		if (url.pathname === '/health') {
			return Response.json({
				status: 'ok',
				timestamp: new Date().toISOString(),
			});
		}

		if (url.pathname === '/saludo') {
			const nombre = url.searchParams.get('nombre')?.trim() || 'desarrollador';
			return Response.json({
				saludo: `Hola, ${nombre}. El Worker respondió correctamente.`,
			});
		}

		return Response.json({ error: 'Ruta no encontrada' }, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `new URL(request.url)`: parsea la URL entrante de forma segura para leer `pathname` y `searchParams`.
2. `url.searchParams.get('nombre')`: extrae parámetros de consulta como `?nombre=Ana`.
3. Devolver `status: 404` explícito para rutas desconocidas evita responder siempre `200 OK`, un error habitual en APIs principiantes.

## Aplicación práctica

Arranca el servidor local con:

```bash
cd mi-primer-worker
npm run dev
```

Y prueba las tres rutas en tu navegador o con `curl`:

```bash
curl http://localhost:8787/
curl http://localhost:8787/health
curl "http://localhost:8787/saludo?nombre=Carlos"
```

## Errores habituales

- **Olvidar ejecutar `new URL(request.url)` y comparar `request.url === '/health'`**: `request.url` siempre contiene la URL completa (`http://localhost:8787/health`), nunca solo el path.
- **No contemplar el 404**: toda petición desconocida (incluido `/favicon.ico`) debe recibir una respuesta explícita.

## Buenas prácticas

- Comienza siempre probando el proyecto en local antes del primer despliegue.
- Usa `Response.json()` para respuestas de API coherentes.

## Ejercicio propuesto

Añade una nueva ruta `/info` que devuelva el método HTTP, el `User-Agent` del cliente (leído con `request.headers.get('User-Agent')`) y la versión de tu API (`"1.0.0"`).

## Resumen

Con `npm create cloudflare@latest` creas en segundos un proyecto TypeScript configurado con `wrangler.jsonc`. Usar `new URL(request.url)` y `Response.json()` permite construir tus primeras rutas HTTP limpias y estándar.

## Documentación oficial

- [Guía oficial de creación de tu primer Worker](https://developers.cloudflare.com/workers/get-started/guide/)
- [CLI create-cloudflare (C3)](https://developers.cloudflare.com/workers/get-started/guide/#1-create-a-new-worker-project)
