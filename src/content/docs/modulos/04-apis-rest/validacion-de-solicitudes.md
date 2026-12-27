---
title: Validación de solicitudes
description: Valida cuerpos JSON y datos de entrada en Cloudflare Workers con funciones estrictas y con Zod para garantizar integridad antes de tocar tu base de datos.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 6
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Validar tipo, presencia, longitud y formato de cada campo recibido en `POST`/`PUT`/`PATCH`.
- Devolver errores de validación claros y accionables por campo (`400 Bad Request`).
- Comparar validación nativa ligera con librerías compatibles con Workers como **Zod**.

## Explicación técnica

TypeScript **no valida datos en tiempo de ejecución**. Una petición `POST` real puede omitir campos, enviar números donde esperas texto o incluir propiedades no deseadas. Validar en el borde de entrada de tu API (capa de ruta) evita errores internos, corrupción de datos y problemas de seguridad.

## Conceptos fundamentales

- **Validación de formato y tamaño**: longitudes mínimas y máximas, rangos numéricos, emails y enums.
- **Sanitización vs validación**: no "arregles mágicamente" un email inválido; recházalo con `400` y explica el motivo.
- **Solo campos permitidos (*allowlist*)**: descarta cualquier propiedad extra no esperada.

## Ejemplo de código

Ejemplo sin dependencias con detalle de errores por campo:

```ts title="src/lib/validate.ts"
import { AppError } from './errors';

export interface CreateUserInput {
	name: string;
	email: string;
	role: 'editor' | 'viewer';
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCreateUser(raw: unknown): CreateUserInput {
	if (!raw || typeof raw !== 'object') {
		throw new AppError('El cuerpo debe ser un objeto JSON', 400, 'INVALID_BODY');
	}

	const input = raw as Record<string, unknown>;
	const errors: string[] = [];

	const name = typeof input.name === 'string' ? input.name.trim() : '';
	if (name.length < 2 || name.length > 80) {
		errors.push('name debe tener entre 2 y 80 caracteres');
	}

	const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
	if (!EMAIL_REGEX.test(email) || email.length > 160) {
		errors.push('email debe tener un formato válido');
	}

	const role = input.role === 'editor' || input.role === 'viewer' ? input.role : null;
	if (!role) {
		errors.push('role debe ser "editor" o "viewer"');
	}

	if (errors.length > 0) {
		throw new AppError(errors.join('; '), 400, 'VALIDATION_ERROR');
	}

	return { name, email, role: role! };
}
```

Alternativa con **Zod** (totalmente compatible con Workers):

```ts title="src/schemas/user.schema.ts"
import { z } from 'zod';

export const createUserSchema = z.object({
	name: z.string().trim().min(2).max(80),
	email: z.string().trim().toLowerCase().email().max(160),
	role: z.enum(['editor', 'viewer']),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
```

## Explicación del código

1. Ambos enfoques devuelven exactamente un objeto limpio `{ name, email, role }`, eliminando cualquier campo extra como `isAdmin: true`.
2. Zod además deriva el tipo TypeScript (`z.infer`) automáticamente para mantener una sola fuente de verdad.

## Aplicación práctica

Protege también el tamaño del cuerpo JSON comprobando la cabecera `Content-Length` antes de llamar `request.json()` cuando recibas entradas públicas.

## Errores habituales

- **Hacer `const body = await request.json() as CreateUserInput`**: no realiza ninguna comprobación real.
- **No validar en servidor porque "ya hay validación en el formulario HTML"**: cualquier cliente `curl` salta el navegador.

## Buenas prácticas

- Normaliza emails a minúsculas y recorta espacios con `.trim()`.
- Incluye siempre longitudes máximas (`max`) para proteger la base de datos y la memoria.

## Ejercicio propuesto

Escribe un validador para `createProductSchema` con los campos `name` (3–100 caracteres), `priceCents` (entero entre 1 y 10000000) y `sku` (opcional, solo mayúsculas, números y guiones).

## Resumen

Toda API profesional valida explícitamente el cuerpo de las solicitudes antes de ejecutar lógica de negocio o consultas SQL, devolviendo `400 Bad Request` y reteniendo únicamente campos permitidos.

## Documentación oficial

- [Validación de esquemas con Zod](https://zod.dev/)
