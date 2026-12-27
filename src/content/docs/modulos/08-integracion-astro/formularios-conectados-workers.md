---
title: Formularios en Astro conectados a Workers
description: Conecta formularios HTML de Astro con endpoints en Cloudflare Workers usando validación en servidor, mejora progresiva y feedback claro al usuario.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 5
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Procesar formularios desde un endpoint Astro/Worker aceptando `application/x-www-form-urlencoded` y `multipart/form-data`.
- Mejorar la experiencia en el navegador con un `<script>` progresivo y mensajes de error accesibles (`aria-live`).

## Explicación técnica

Un buen formulario web funciona incluso si JavaScript falla (envío HTML `POST` clásico) y mejora la experiencia cuando JavaScript intercepta el evento `submit` para mostrar confirmación sin recargar la página.

## Ejemplo de código

```astro title="src/pages/contacto.astro"
---
export const prerender = true;
---

<form id="contact-form" method="POST" action="/api/contact">
	<label for="name">Nombre</label>
	<input id="name" name="name" type="text" required minlength="2" maxlength="80" />

	<label for="email">Correo electrónico</label>
	<input id="email" name="email" type="email" required maxlength="160" />

	<label for="message">Mensaje</label>
	<textarea id="message" name="message" required minlength="10" maxlength="2000"></textarea>

	<button type="submit">Enviar mensaje</button>
	<p id="form-status" role="status" aria-live="polite"></p>
</form>

<script>
	const form = document.querySelector<HTMLFormElement>('#contact-form');
	const status = document.querySelector<HTMLParagraphElement>('#form-status');

	form?.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (!status) return;
		status.textContent = 'Enviando...';

		try {
			const res = await fetch('/api/contact', {
				method: 'POST',
				body: new FormData(form),
			});
			const data = (await res.json()) as { message?: string; error?: string };

			if (!res.ok) {
				status.textContent = data.error ?? 'No se pudo enviar el formulario.';
				return;
			}
			form.reset();
			status.textContent = data.message ?? 'Mensaje enviado correctamente.';
		} catch {
			status.textContent = 'Error de red. Inténtalo de nuevo.';
		}
	});
</script>
```

Endpoint en Astro/Worker (`src/pages/api/contact.ts`):

```ts title="src/pages/api/contact.ts"
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
	const form = await request.formData();
	const name = String(form.get('name') ?? '').trim();
	const email = String(form.get('email') ?? '').trim().toLowerCase();
	const message = String(form.get('message') ?? '').trim();

	if (name.length < 2 || !email.includes('@') || message.length < 10) {
		return Response.json(
			{ error: 'Revisa los campos obligatorios del formulario.' },
			{ status: 400 }
		);
	}

	await env.DB.prepare(
		'INSERT INTO contact_messages (id, name, email, message) VALUES (?, ?, ?, ?)'
	)
		.bind(crypto.randomUUID(), name, email, message)
		.run();

	return Response.json(
		{ message: 'Gracias. Hemos recibido tu mensaje.' },
		{ status: 201 }
	);
};
```

## Explicación del código

1. La página `/contacto` puede permanecer **estática** (`prerender = true`), mientras `/api/contact` es **dinámico** (`prerender = false`).
2. `new FormData(form)`: envía automáticamente todos los campos sin construir JSON manualmente.
3. `role="status" aria-live="polite"`: anuncia el resultado a lectores de pantalla.

## Aplicación práctica

Añade protección **Turnstile**, un campo *honeypot* oculto y envío de correo mediante Resend (ver Proyecto 2 del Módulo 09).

## Errores habituales

- **Deshabilitar el envío nativo sin manejar errores de red en el `catch`**.
- **Confiar solo en `required` y `minlength` del HTML sin validar en el endpoint**.

## Buenas prácticas

- Deshabilita el botón mientras dura el envío para evitar dobles inserciones en D1.

## Ejercicio propuesto

Añade un campo oculto `website` (*honeypot*) al formulario; en el servidor, si llega relleno, devuelve `200 OK` silenciosamente sin insertar nada en D1.

## Resumen

Con Astro puedes mantener los formularios en páginas estáticas rápidas y conectarlos mediante `FormData` a endpoints dinámicos en Workers con validación estricta en servidor.

## Documentación oficial

- [Formularios y endpoints en Astro](https://docs.astro.build/en/guides/endpoints/)
