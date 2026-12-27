---
title: "Proyecto 1: API REST para usuarios, productos y registros"
description: Construye una API REST completa con Cloudflare Workers, TypeScript y D1 para gestionar usuarios, productos y registros de actividad con autenticación Bearer.
module: Aplicaciones reales
moduleNumber: 9
moduleSlug: 09-aplicaciones-reales
order: 1
level: Avanzado
duration: 45 min
kind: proyecto
---

## Objetivos de aprendizaje

- Diseñar y desplegar una API REST multi-entidad conectada a Cloudflare D1.
- Implementar migraciones SQL relacionales, validación estricta, auditoría de eventos y protección mediante token Bearer.
- Verificar cada endpoint con pruebas `curl` y desplegar en producción.

## Arquitectura del proyecto

```text
api-gestion/
├── migrations/
│   └── 0001_initial.sql
├── src/
│   ├── index.ts
│   └── lib/
│       └── auth.ts
├── wrangler.jsonc
└── package.json
```

**Decisiones técnicas:**
- **Cloudflare D1** como base relacional con claves foráneas entre `records` y `users`/`products`.
- **Precios en céntimos enteros (`price_cents`)** para eliminar errores de redondeo.
- **Auditoría en `records`** mediante `db.batch()` al crear o modificar productos para asegurar consistencia transaccional.
- **Autenticación por token Bearer** en comparación en tiempo constante (`timingSafeEqual`).

## Configuración

```jsonc title="wrangler.jsonc"
{
	"$schema": "./node_modules/wrangler/config-schema.json",
	"name": "api-gestion-recursos",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"observability": { "enabled": true },
	"d1_databases": [
		{
			"binding": "DB",
			"database_name": "gestion-db",
			"database_id": "<DATABASE_ID>",
			"migrations_dir": "migrations"
		}
	]
}
```

## Esquema de base de datos

```sql title="migrations/0001_initial.sql"
CREATE TABLE users (
	id TEXT PRIMARY KEY,
	name TEXT NOT NULL,
	email TEXT NOT NULL UNIQUE,
	role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE products (
	id TEXT PRIMARY KEY,
	sku TEXT NOT NULL UNIQUE,
	name TEXT NOT NULL,
	price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
	stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE records (
	id TEXT PRIMARY KEY,
	entity_type TEXT NOT NULL CHECK (entity_type IN ('user', 'product')),
	entity_id TEXT NOT NULL,
	action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'deleted')),
	detail TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX idx_records_created ON records (created_at DESC);
```

## Código completo

```ts title="src/lib/auth.ts"
async function sha256(text: string): Promise<Uint8Array> {
	return new Uint8Array(
		await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
	);
}

export async function isAuthorized(request: Request, token: string | undefined): Promise<boolean> {
	if (!token) return false;
	const auth = request.headers.get('Authorization') ?? '';
	if (!auth.startsWith('Bearer ')) return false;
	const provided = auth.slice(7).trim();
	if (!provided) return false;

	const [a, b] = await Promise.all([sha256(provided), sha256(token)]);
	return crypto.subtle.timingSafeEqual(a, b);
}
```

```ts title="src/index.ts"
import { isAuthorized } from './lib/auth';

export interface Env {
	DB: D1Database;
	ADMIN_API_TOKEN: string;
}

const productIdPattern = new URLPattern({ pathname: '/api/v1/products/:id' });

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/api/health') {
			return Response.json({ status: 'ok' });
		}

		if (!(await isAuthorized(request, env.ADMIN_API_TOKEN))) {
			return Response.json({ error: 'No autorizado' }, { status: 401 });
		}

		try {
			// GET /api/v1/users
			if (url.pathname === '/api/v1/users' && request.method === 'GET') {
				const { results } = await env.DB.prepare(
					'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC LIMIT 50'
				).all();
				return Response.json({ data: results });
			}

			// POST /api/v1/users
			if (url.pathname === '/api/v1/users' && request.method === 'POST') {
				const body = (await request.json()) as {
					name?: string;
					email?: string;
					role?: string;
				};
				const name = body.name?.trim() ?? '';
				const email = body.email?.trim().toLowerCase() ?? '';
				const role = body.role === 'admin' ? 'admin' : 'staff';

				if (name.length < 2 || !email.includes('@')) {
					return Response.json({ error: 'Datos de usuario inválidos' }, { status: 400 });
				}

				const id = crypto.randomUUID();
				await env.DB.batch([
					env.DB.prepare(
						'INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)'
					).bind(id, name, email, role),
					env.DB.prepare(
						'INSERT INTO records (id, entity_type, entity_id, action, detail) VALUES (?, ?, ?, ?, ?)'
					).bind(crypto.randomUUID(), 'user', id, 'created', `Usuario ${email}`),
				]);

				return Response.json({ data: { id, name, email, role } }, { status: 201 });
			}

			// GET /api/v1/products
			if (url.pathname === '/api/v1/products' && request.method === 'GET') {
				const { results } = await env.DB.prepare(
					'SELECT id, sku, name, price_cents, stock, created_at FROM products ORDER BY created_at DESC LIMIT 50'
				).all();
				return Response.json({ data: results });
			}

			// POST /api/v1/products
			if (url.pathname === '/api/v1/products' && request.method === 'POST') {
				const body = (await request.json()) as {
					sku?: string;
					name?: string;
					priceCents?: number;
					stock?: number;
				};
				const sku = body.sku?.trim().toUpperCase() ?? '';
				const name = body.name?.trim() ?? '';
				const priceCents = Number(body.priceCents);
				const stock = Number(body.stock ?? 0);

				if (!sku || name.length < 2 || !Number.isInteger(priceCents) || priceCents < 0 || !Number.isInteger(stock) || stock < 0) {
					return Response.json({ error: 'Datos de producto inválidos' }, { status: 400 });
				}

				const id = crypto.randomUUID();
				await env.DB.batch([
					env.DB.prepare(
						'INSERT INTO products (id, sku, name, price_cents, stock) VALUES (?, ?, ?, ?, ?)'
					).bind(id, sku, name, priceCents, stock),
					env.DB.prepare(
						'INSERT INTO records (id, entity_type, entity_id, action, detail) VALUES (?, ?, ?, ?, ?)'
					).bind(crypto.randomUUID(), 'product', id, 'created', `Producto ${sku}`),
				]);

				return Response.json({ data: { id, sku, name, priceCents, stock } }, { status: 201 });
			}

			// DELETE /api/v1/products/:id
			const match = productIdPattern.exec(request.url);
			if (match && request.method === 'DELETE') {
				const id = match.pathname.groups.id ?? '';
				const existing = await env.DB.prepare('SELECT sku FROM products WHERE id = ?')
					.bind(id)
					.first<{ sku: string }>();

				if (!existing) {
					return Response.json({ error: 'Producto no encontrado' }, { status: 404 });
				}

				await env.DB.batch([
					env.DB.prepare('DELETE FROM products WHERE id = ?').bind(id),
					env.DB.prepare(
						'INSERT INTO records (id, entity_type, entity_id, action, detail) VALUES (?, ?, ?, ?, ?)'
					).bind(crypto.randomUUID(), 'product', id, 'deleted', `Eliminado ${existing.sku}`),
				]);

				return new Response(null, { status: 204 });
			}

			// GET /api/v1/records
			if (url.pathname === '/api/v1/records' && request.method === 'GET') {
				const { results } = await env.DB.prepare(
					'SELECT id, entity_type, entity_id, action, detail, created_at FROM records ORDER BY created_at DESC LIMIT 100'
				).all();
				return Response.json({ data: results });
			}

			return Response.json({ error: 'Ruta no encontrada' }, { status: 404 });
		} catch (error) {
			const msg = error instanceof Error ? error.message : '';
			if (msg.includes('UNIQUE constraint failed')) {
				return Response.json({ error: 'El registro ya existe (email o SKU duplicado)' }, { status: 409 });
			}
			console.error(JSON.stringify({ level: 'error', path: url.pathname, error: msg }));
			return Response.json({ error: 'Error interno del servidor' }, { status: 500 });
		}
	},
} satisfies ExportedHandler<Env>;
```

## Pruebas

```bash
# Aplicar migración local y configurar .dev.vars
echo "ADMIN_API_TOKEN=dev-secret-token" > .dev.vars
npx wrangler d1 migrations apply gestion-db --local
npx wrangler dev

# Probar creación de usuario y producto
curl -i -X POST http://localhost:8787/api/v1/users \
  -H "Authorization: Bearer dev-secret-token" \
  -H "Content-Type: application/json" \
  -d '{"name":"Lucía","email":"lucia@ejemplo.com","role":"admin"}'

curl -i -X POST http://localhost:8787/api/v1/products \
  -H "Authorization: Bearer dev-secret-token" \
  -H "Content-Type: application/json" \
  -d '{"sku":"KB-001","name":"Teclado Mecánico","priceCents":8900,"stock":12}'

# Consultar registros de auditoría
curl -H "Authorization: Bearer dev-secret-token" http://localhost:8787/api/v1/records
```

## Despliegue

```bash
npx wrangler d1 create gestion-db
# Copia el database_id en wrangler.jsonc
npx wrangler d1 migrations apply gestion-db --remote
npx wrangler secret put ADMIN_API_TOKEN
npx wrangler deploy
```

## Errores habituales

- **Olvidar configurar `ADMIN_API_TOKEN` en producción** (todas las peticiones devolverán `401`).
- **No aplicar la migración remota antes de desplegar**.

## Buenas prácticas y ejercicio de ampliación

Añade `PATCH /api/v1/products/:id` para actualizar precio y stock registrando también la acción `'updated'` en la tabla `records` dentro del mismo `db.batch()`.

## Resumen

En este proyecto integraste D1, migraciones, transacciones `batch()`, auditoría automática y autenticación Bearer con comparación en tiempo constante en una API REST lista para producción.

## Documentación oficial

- [Cloudflare D1 Worker API](https://developers.cloudflare.com/d1/worker-api/)
- [Web Crypto API en Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
