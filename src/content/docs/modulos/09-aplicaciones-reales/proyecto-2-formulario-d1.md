---
title: "Proyecto 2: Formulario de contacto con D1 y correo externo"
description: Crea un backend de formulario de contacto con almacenamiento en D1, validación, honeypot anti-spam y notificación por correo con Resend.
module: Aplicaciones reales
moduleNumber: 9
moduleSlug: 09-aplicaciones-reales
order: 2
level: Intermedio
duration: 35 min
kind: proyecto
---

## Objetivos de aprendizaje

- Guardar cada envío de contacto de forma duradera en Cloudflare D1 antes de intentar enviar el correo.
- Notificar mediante un proveedor externo HTTP (`Resend`) sin exponer API keys en el frontend.
- Proteger el endpoint con validación estricta, *honeypot* y escape HTML en el correo.

## Arquitectura del proyecto

```text
Navegador → POST /api/contact → Validación + Honeypot → INSERT en D1 → ctx.waitUntil(Resend API)
```

**Decisiones técnicas:**
- **D1 primero**: si el proveedor de correo falla temporalmente, el mensaje del usuario **no se pierde** y queda registrado con `email_status = 'pending'` o `'failed'`.
- **`ctx.waitUntil`**: responde rápido al usuario mientras el Worker completa el envío HTTP al proveedor de correo.
- **Escape HTML obligatorio**: evita inyección HTML/phishing dentro del correo recibido por el equipo.

## Configuración y esquema

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "contacto-worker",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"observability": { "enabled": true },
	"vars": {
		"ALLOWED_ORIGIN": "https://midominio.com",
		"MAIL_FROM": "Notificaciones <no-reply@midominio.com>"
	},
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "contacto-db",
			"database_id": "<DATABASE_ID>",
			"migrations_dir": "migrations"
		}
	]
}
```

```sql title="migrations/0001_contact_messages.sql"
CREATE TABLE contact_messages (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	email TEXT NOT NULL,
	message TEXT NOT NULL,
	email_status TEXT NOT NULL DEFAULT 'pending' CHECK (email_status IN ('pending', 'sent', 'failed')),
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX idx_contact_created ON contact_messages (created_at DESC);
```

## Código completo

```ts title="src/index.ts"
export interface Env {
	DB: D1Database;
	ALLOWED_ORIGIN: string;
	MAIL_FROM: string;
	CONTACT_TO_EMAIL: string; // secreto
	RESEND_API_KEY: string;   // secreto
}

function escapeHtml(text: string): string {
	return text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

async function sendNotificationEmail(
	env: Env,
	record: { id: string; name: string; email: string; message: string }
): Promise<void> {
	try {
		const res = await fetch('https://api.resend.com/emails', {
			method: 'POST',
			headers: {
				Authorization: `Bearer ${env.RESEND_API_KEY}`,
				'Content-Type': 'application/json',
			},
			body: JSON.stringify({
				from: env.MAIL_FROM,
				to: [env.CONTACT_TO_EMAIL],
				reply_to: record.email,
				subject: `Nuevo contacto de ${record.name}`,
				html: `
					<h2>Nuevo mensaje recibido</h2>
					<p><strong>Nombre:</strong> ${escapeHtml(record.name)}</p>
					<p><strong>Email:</strong> ${escapeHtml(record.email)}</p>
					<p><strong>Mensaje:</strong></p>
					<p>${escapeHtml(record.message).replace(/\n/g, '<br>')}</p>
				`,
			}),
			signal: AbortSignal.timeout(5000),
		});

		const nextStatus = res.ok ? 'sent' : 'failed';
		await env.DB.prepare('UPDATE contact_messages SET email_status = ? WHERE id = ?')
			.bind(nextStatus, record.id)
			.run();
	} catch (err) {
		console.error('Error enviando correo:', err);
		await env.DB.prepare('UPDATE contact_messages SET email_status = ? WHERE id = ?')
			.bind('failed', record.id)
			.run();
	}
}

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		const cors = {
			'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
			'Access-Control-Allow-Methods': 'POST, OPTIONS',
			'Access-Control-Allow-Headers': 'Content-Type',
			Vary: 'Origin',
		};

		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: cors });
		}

		const url = new URL(request.url);
		if (url.pathname !== '/api/contact' || request.method !== 'POST') {
			return Response.json({ error: 'No encontrado' }, { status: 404, headers: cors });
		}

		const contentType = request.headers.get('Content-Type') ?? '';
		let name = '';
		let email = '';
		let message = '';
		let honeypot = '';

		if (contentType.includes('application/json')) {
			const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
			name = String(body.name ?? '').trim();
			email = String(body.email ?? '').trim().toLowerCase();
			message = String(body.message ?? '').trim();
			honeypot = String(body.website ?? '').trim();
		} else {
			const form = await request.formData();
			name = String(form.get('name') ?? '').trim();
			email = String(form.get('email') ?? '').trim().toLowerCase();
			message = String(form.get('message') ?? '').trim();
			honeypot = String(form.get('website') ?? '').trim();
		}

		// Si un bot rellenó el campo oculto, responde éxito sin guardar ni enviar correo
		if (honeypot.length > 0) {
			return Response.json({ message: 'Mensaje recibido.' }, { status: 200, headers: cors });
		}

		if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10 || message.length > 3000) {
			return Response.json(
				{ error: 'Completa correctamente nombre, email y mensaje (mínimo 10 caracteres).' },
				{ status: 400, headers: cors }
			);
		}

		const id = crypto.randomUUID();
		await env.DB.prepare(
			'INSERT INTO contact_messages (id, name, email, message, email_status) VALUES (?, ?, ?, ?, ?)'
		)
			.bind(id, name, email, message, 'pending')
			.run();

		ctx.waitUntil(sendNotificationEmail(env, { id, name, email, message }));

		return Response.json(
			{ id, message: 'Gracias. Hemos guardado tu mensaje y te responderemos pronto.' },
			{ status: 201, headers: cors }
		);
	},
} satisfies ExportedHandler<Env>;
```

## Pruebas

```bash
curl -i -X POST http://localhost:8787/api/contact \
  -H "Content-Type: application/json" \
  -d '{"name":"Marta","email":"marta@ejemplo.com","message":"Quiero más información sobre el servicio."}'

npx wrangler d1 execute contacto-db --local --command="SELECT id, name, email_status FROM contact_messages;"
```

## Despliegue

```bash
npx wrangler d1 migrations apply contacto-db --remote
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put CONTACT_TO_EMAIL
npx wrangler deploy
```

## Errores habituales y ejercicio de ampliación

- **No verificar tu dominio remitente (`MAIL_FROM`) en Resend** hace que la API rechace el envío.
- **Ejercicio**: añade verificación server-side de Cloudflare Turnstile antes del `INSERT` en D1.

## Resumen

Persistir primero en D1 y despachar el correo en segundo plano con `ctx.waitUntil` garantiza cero pérdida de mensajes, tiempos de respuesta rápidos y seguridad frente a spam e inyección HTML.

## Documentación oficial

- [Cloudflare D1](https://developers.cloudflare.com/d1/)
- [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/)
