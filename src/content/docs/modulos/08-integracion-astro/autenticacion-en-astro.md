---
title: Autenticación en aplicaciones Astro con Workers
description: Implementa middleware de Astro (src/middleware.ts) para leer sesiones desde D1, inyectar Astro.locals.user y proteger rutas privadas y APIs.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 7
level: Avanzado
duration: 14 min
---

## Objetivos de aprendizaje

- Usar `src/middleware.ts` de Astro para resolver la sesión del usuario en cada petición SSR o API.
- Tipar `Astro.locals.user` en `src/env.d.ts`.
- Proteger tanto páginas (`/panel/*`) con redirección `302` como APIs (`/api/private/*`) con `401`.

## Explicación técnica

El middleware de Astro se ejecuta antes de renderizar cualquier página dinámica o endpoint `/api/*`. Es el lugar perfecto para leer la cookie `HttpOnly`, validarla contra D1 y rellenar `context.locals.user`.

## Ejemplo de código

```ts title="src/env.d.ts"
/// <reference path="../.astro/types.d.ts" />

declare namespace App {
	interface Locals {
		user: {
			id: string;
			email: string;
			name: string;
			role: 'admin' | 'user';
		} | null;
	}
}
```

```ts title="src/middleware.ts"
import { defineMiddleware } from 'astro:middleware';
import { env } from 'cloudflare:workers';
import { getSessionUser } from './lib/sessions';

export const onRequest = defineMiddleware(async (context, next) => {
	const pathname = context.url.pathname;

	// Evita consultar D1 en rutas estáticas o assets públicos
	if (pathname.startsWith('/_astro/') || pathname === '/favicon.svg') {
		return next();
	}

	context.locals.user = await getSessionUser(context.request, env.DB);

	if (pathname.startsWith('/panel') && !context.locals.user) {
		return context.redirect('/login');
	}

	if (pathname.startsWith('/api/private') && !context.locals.user) {
		return Response.json(
			{ error: 'Sesión requerida' },
			{ status: 401 }
		);
	}

	return next();
});
```

## Explicación del código

1. En páginas `/panel/*` sin sesión redirige a `/login`.
2. En endpoints `/api/private/*` sin sesión devuelve `401 JSON` (nunca una redirección HTML).
3. El middleware omite assets internos `/_astro/` para ahorrar invocaciones innecesarias a D1.

## Aplicación práctica

Cualquier componente o página privada puede leer simplemente `const user = Astro.locals.user;` sabiendo que el middleware ya verificó la sesión.

## Errores habituales

- **Devolver `redirect('/login')` en una ruta `/api/*`**: `fetch()` recibirá HTML con código `200` en lugar de un `401`.
- **Olvidar validar además el rol o la propiedad del recurso dentro de cada endpoint**.

## Buenas prácticas

- Asegura `Cache-Control: private, no-store` en todas las páginas bajo `/panel/*`.

## Ejercicio propuesto

Amplía `src/middleware.ts` para proteger también `/admin/*` exigiendo `context.locals.user?.role === 'admin'` (redirigiendo o devolviendo `403` si el rol no coincide).

## Resumen

El middleware de Astro unido a `Astro.locals` y sesiones opacas en D1 centraliza la autenticación de páginas y APIs de manera limpia y segura.

## Documentación oficial

- [Middleware en Astro](https://docs.astro.build/en/guides/middleware/)
