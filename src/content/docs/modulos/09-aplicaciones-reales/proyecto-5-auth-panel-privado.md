---
title: "Proyecto 5: Sistema de autenticación y panel privado"
description: Implementa registro, inicio de sesión, cierre de sesión, hash PBKDF2, sesiones opacas en D1 y panel privado protegido con Astro middleware.
module: Aplicaciones reales
moduleNumber: 9
moduleSlug: 09-aplicaciones-reales
order: 5
level: Avanzado
duration: 50 min
kind: proyecto
---

## Objetivos de aprendizaje

- Construir un flujo completo de autenticación seguro sin depender de servicios de pago.
- Proteger `/panel` y `/api/me` mediante cookies `HttpOnly`, `Secure` y `SameSite=Lax`.

## Esquema de base de datos

```sql title="migrations/0001_auth.sql"
CREATE TABLE users (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	email TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE sessions (
	token_hash TEXT PRIMARY KEY,
	user_id TEXT NOT NULL,
	expires_at TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
	FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user ON sessions (user_id);
CREATE INDEX idx_sessions_expires ON sessions (expires_at);
```

## Endpoints de autenticación

Reutiliza `hashPassword` / `verifyPassword` (Módulo 07, lección 3) y `createSession` / `clearSessionCookie` / `getSessionUser` (Módulo 07, lección 4).

```ts title="src/pages/api/auth/register.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { hashPassword } from '../../../lib/password';
import { createSession } from '../../../lib/sessions';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const body = (await request.json().catch(() => null)) as {
		name?: string;
		email?: string;
		password?: string;
	} | null;

	const name = body?.name?.trim() ?? '';
	const email = body?.email?.trim().toLowerCase() ?? '';
	const password = body?.password ?? '';

	if (name.length < 2 || !email.includes('@') || password.length < 8) {
		return Response.json(
			{ error: 'Nombre, email válido y contraseña de al menos 8 caracteres requeridos.' },
			{ status: 400 }
		);
	}

	const passwordHash = await hashPassword(password);
	const userId = crypto.randomUUID();

	try {
		await env.DB.prepare(
			'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
		)
			.bind(userId, name, email, passwordHash, 'user')
			.run();
	} catch {
		return Response.json({ error: 'Ese correo ya está registrado.' }, { status: 409 });
	}

	const cookie = await createSession(env.DB, userId);
	return Response.json(
		{ data: { id: userId, name, email } },
		{ status: 201, headers: { 'Set-Cookie': cookie } }
	);
};
```

```ts title="src/pages/api/auth/login.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { verifyPassword } from '../../../lib/password';
import { createSession } from '../../../lib/sessions';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const body = (await request.json().catch(() => null)) as {
		email?: string;
		password?: string;
	} | null;

	const email = body?.email?.trim().toLowerCase() ?? '';
	const password = body?.password ?? '';

	const user = await env.DB.prepare(
		'SELECT id, name, email, role, password_hash FROM users WHERE email = ?'
	)
		.bind(email)
		.first<{ id: string; name: string; email: string; role: string; password_hash: string }>();

	if (!user || !(await verifyPassword(password, user.password_hash))) {
		return Response.json({ error: 'Credenciales inválidas.' }, { status: 401 });
	}

	const cookie = await createSession(env.DB, user.id);
	return Response.json(
		{ data: { id: user.id, name: user.name, email: user.email, role: user.role } },
		{ status: 200, headers: { 'Set-Cookie': cookie } }
	);
};
```

```ts title="src/pages/api/auth/logout.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { clearSessionCookie, revokeSession } from '../../../lib/sessions';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	await revokeSession(request, env.DB);
	return new Response(null, {
		status: 204,
		headers: { 'Set-Cookie': clearSessionCookie() },
	});
};
```

## Middleware y panel privado

En `src/middleware.ts`, carga `context.locals.user` desde `getSessionUser(context.request, env.DB)` y protege `/panel` redirigiendo a `/login` si no hay sesión.

```astro title="src/pages/panel/index.astro"
---
export const prerender = false;
const user = Astro.locals.user!;
Astro.response.headers.set('Cache-Control', 'private, no-store');
---

<main>
	<h1>Panel privado</h1>
	<p>Sesión iniciada como <strong>{user.name}</strong> ({user.email}).</p>
	<p>Rol asignado: {user.role}</p>
	<form method="POST" action="/api/auth/logout">
		<button type="submit">Cerrar sesión</button>
	</form>
</main>
```

## Pruebas y despliegue

1. Registra un usuario en `POST /api/auth/register` y comprueba la cabecera `Set-Cookie`.
2. Intenta abrir `/panel` sin cookie y confirma que redirige a `/login`.
3. Añade rate limiting en `/api/auth/login` (Módulo 07, lección 8) antes de abrir a tráfico público.
4. Despliega con `npx wrangler d1 migrations apply auth-db --remote && npx astro build && npx wrangler deploy`.

## Resumen

Un sistema propio de autenticación con PBKDF2, sesiones hasheadas en D1, cookies `HttpOnly; Secure; SameSite=Lax` y middleware Astro te ofrece control total, revocación inmediata y cero exposición de tokens al cliente.

## Documentación oficial

- [Web Crypto API en Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
- [Middleware en Astro](https://docs.astro.build/en/guides/middleware/)
