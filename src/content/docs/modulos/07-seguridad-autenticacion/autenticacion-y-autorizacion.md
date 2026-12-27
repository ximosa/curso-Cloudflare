---
title: Autenticación y autorización
description: Diferencia autenticación (quién eres) de autorización (qué puedes hacer) e implementa sesiones seguras con cookies HttpOnly en Cloudflare Workers y D1.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 4
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Distinguir claramente entre **autenticación (AuthN)** → `401` y **autorización (AuthZ)** → `403`.
- Implementar sesiones opacas almacenadas en D1 con cookies `HttpOnly`, `Secure` y `SameSite=Lax`.

## Explicación técnica

Las sesiones opacas con cookies `HttpOnly` siguen siendo el estándar más seguro y fácil de revocar para aplicaciones web con Astro y Workers:
- El navegador envía la cookie automáticamente en cada petición del mismo dominio.
- JavaScript del navegador **no puede leer** la cookie (`HttpOnly`), reduciendo el impacto de un XSS.
- Al guardar el hash del token en D1, puedes **cerrar sesión o revocar accesos al instante**.

## Ejemplo de código

```ts title="src/lib/sessions.ts"
const SESSION_COOKIE = 'cf_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 días

async function sha256Hex(value: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		'SHA-256',
		new TextEncoder().encode(value)
	);
	return [...new Uint8Array(digest)]
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}

export async function createSession(db: D1Database, userId: string): Promise<string> {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	const rawToken = btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');

	const tokenHash = await sha256Hex(rawToken);
	const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

	await db
		.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
		.bind(tokenHash, userId, expiresAt)
		.run();

	return `${SESSION_COOKIE}=${rawToken}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}`;
}

export function clearSessionCookie(): string {
	return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export async function getSessionUser(request: Request, db: D1Database) {
	const cookieHeader = request.headers.get('Cookie') ?? '';
	const match = cookieHeader
		.split(';')
		.map((c) => c.trim())
		.find((c) => c.startsWith(`${SESSION_COOKIE}=`));

	if (!match) return null;

	const rawToken = match.slice(SESSION_COOKIE.length + 1);
	if (!rawToken) return null;

	const tokenHash = await sha256Hex(rawToken);
	const now = new Date().toISOString();

	return db
		.prepare(
			`SELECT u.id, u.email, u.name, u.role
			 FROM sessions s
			 JOIN users u ON u.id = s.user_id
			 WHERE s.token_hash = ? AND s.expires_at > ?`
		)
		.bind(tokenHash, now)
		.first<{ id: string; email: string; name: string; role: 'admin' | 'user' }>();
}
```

## Explicación del código

1. En D1 nunca guardamos el `rawToken`, solo su hash SHA-256 (`token_hash`).
2. `HttpOnly; Secure; SameSite=Lax`: protege la cookie frente a lectura JS, envío por HTTP plano y la mayoría de ataques CSRF.
3. `JOIN users` con `s.expires_at > ?`: verifica existencia y expiración de la sesión en una sola consulta SQL.

*(En desarrollo local `http://localhost:8787`, los navegadores modernos permiten cookies `Secure` sobre `localhost`; si pruebas en otro host HTTP local, controla el flag `Secure` según `url.protocol === 'https:'`.)*

## Aplicación práctica

Al hacer logout, borra la fila de `sessions` en D1 **y** devuelve `Set-Cookie: clearSessionCookie()` para invalidar tanto el lado servidor como el navegador.

## Errores habituales

- **Guardar tokens de sesión o JWT en `localStorage`**: cualquier script XSS puede leerlos y robar la cuenta.
- **No revocar sesiones en el servidor al cerrar sesión o cambiar la contraseña**.

## Buenas prácticas

- Rota el ID de sesión cada vez que un usuario inicia sesión o cambia su nivel de privilegio.
- Limpia sesiones caducadas periódicamente mediante un Cron Trigger.

## Ejercicio propuesto

Añade una función `revokeSession(request, db)` que lea la cookie, calcule el hash y ejecute `DELETE FROM sessions WHERE token_hash = ?`.

## Resumen

Las sesiones opacas respaldadas por D1 (almacenando solo hashes) con cookies `HttpOnly; Secure; SameSite=Lax` proporcionan autenticación sólida, sencilla y revocable en el acto.

## Documentación oficial

- [Cookies HTTP en MDN](https://developer.mozilla.org/es/docs/Web/HTTP/Cookies)
