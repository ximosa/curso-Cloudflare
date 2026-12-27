---
title: Protección de endpoints en Workers
description: Construye guardas reutilizables requireAuth y requireRole para proteger rutas privadas y evitar acceso indebido por omisión.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 5
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Centralizar la verificación de sesión y rol en helpers reutilizables.
- Aplicar el principio *fail-closed* (negar por defecto si algo falla).

## Explicación técnica

Ocultar un botón en el frontend **no protege ningún endpoint**. Cada ruta privada del Worker debe comprobar autenticación y permisos directamente en el servidor antes de leer o modificar cualquier dato.

## Ejemplo de código

```ts title="src/lib/guards.ts"
import { AppError } from './errors';
import { getSessionUser } from './sessions';

export interface AuthUser {
	id: string;
	email: string;
	name: string;
	role: 'admin' | 'user';
}

export async function requireAuth(
	request: Request,
	db: D1Database
): Promise<AuthUser> {
	const user = await getSessionUser(request, db);
	if (!user) {
		throw new AppError('Debes iniciar sesión para continuar', 401, 'UNAUTHORIZED');
	}
	return user;
}

export async function requireRole(
	request: Request,
	db: D1Database,
	allowedRoles: Array<'admin' | 'user'>
): Promise<AuthUser> {
	const user = await requireAuth(request, db);
	if (!allowedRoles.includes(user.role)) {
		throw new AppError('No tienes permisos para realizar esta acción', 403, 'FORBIDDEN');
	}
	return user;
}
```

Uso en una ruta administrativa:

```ts title="src/routes/admin.ts"
import { requireRole } from '../lib/guards';

export async function handleListAllUsers(request: Request, db: D1Database): Promise<Response> {
	await requireRole(request, db, ['admin']);

	const { results } = await db
		.prepare('SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 50')
		.all();

	return Response.json({ data: results });
}
```

## Explicación del código

1. `requireAuth` resuelve primero la identidad y devuelve `401` si no existe sesión válida.
2. `requireRole` comprueba además que el rol está autorizado y devuelve `403`.
3. Todas las operaciones de lectura/escritura del usuario deben filtrar además por `user.id` en SQL cuando sean recursos personales.

## Aplicación práctica

Para endpoints `POST`/`PUT`/`PATCH`/`DELETE` autenticados por cookie, comprueba también la cabecera `Origin` o `Sec-Fetch-Site` para bloquear envíos cruzados (*CSRF*).

## Errores habituales

- **Comprobar autenticación solo en la página SSR de Astro y olvidar proteger la API `/api/*`**.
- **Confiar en una cabecera enviada por el cliente como `X-User-Id` o `X-Role`**.

## Buenas prácticas

- Mantén una lista explícita de rutas públicas (`/api/health`, `/api/auth/login`, `/api/auth/register`) y exige `requireAuth` en el resto.

## Ejercicio propuesto

Implementa un helper `verifySameOrigin(request, allowedOrigin)` que lance `403 Forbidden` en peticiones `POST`/`PATCH`/`DELETE` cuya cabecera `Origin` no coincida con el dominio de la aplicación.

## Resumen

Proteger endpoints significa verificar identidad (`401`), permisos (`403`) y propiedad del recurso en el servidor en cada petición, nunca solo en la interfaz de usuario.

## Documentación oficial

- [OWASP API Security Top 10](https://owasp.org/www-project-api-security/)
