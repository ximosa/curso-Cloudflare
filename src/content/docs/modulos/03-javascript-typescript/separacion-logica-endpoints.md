---
title: Separación entre lógica de negocio y endpoints
description: Aplica arquitectura en capas en Cloudflare Workers aislando las reglas de negocio de HTTP y de los bindings para escribir código testeable y portable.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 12
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Separar claramente la capa HTTP (`routes`), la lógica de negocio (`services`) y la persistencia (`repositories`).
- Comprobar lo sencillo que resulta probar reglas de negocio puras sin levantar el runtime HTTP.
- Reducir el acoplamiento a `Request`, `Response` y APIs específicas de Cloudflare.

## Explicación técnica

Uno de los errores más frecuentes al construir APIs en Workers es escribir la validación, la lógica de negocio y las consultas SQL directamente dentro del `fetch()`. Cuando la aplicación crece o necesitas reutilizar esa lógica desde un **Cron Trigger** o una **Queue**, te ves obligado a duplicar código.

Separar capas resuelve ese problema de raíz:
- **Endpoint (HTTP)**: lee `Request`, valida formato básico, llama al servicio y devuelve `Response`.
- **Servicio (Negocio)**: aplica reglas (estados válidos, permisos, cálculos, invariantes) y coordina repositorios.
- **Repositorio (Datos)**: ejecuta consultas D1, lecturas KV o subidas a R2.

## Ejemplo de código

```ts title="src/repositories/products.repo.ts"
export interface Product {
	id: string;
	name: string;
	priceCents: number;
	stock: number;
}

export interface ProductRepository {
	findById(id: string): Promise<Product | null>;
	updateStock(id: string, nextStock: number): Promise<void>;
}

export function createD1ProductRepo(db: D1Database): ProductRepository {
	return {
		async findById(id) {
			return db
				.prepare('SELECT id, name, price_cents AS priceCents, stock FROM products WHERE id = ?')
				.bind(id)
				.first<Product>();
		},
		async updateStock(id, nextStock) {
			await db
				.prepare('UPDATE products SET stock = ? WHERE id = ?')
				.bind(nextStock, id)
				.run();
		},
	};
}
```

```ts title="src/services/products.service.ts"
import { AppError } from '../lib/errors';
import type { Product, ProductRepository } from '../repositories/products.repo';

export async function reserveStock(
	repo: ProductRepository,
	productId: string,
	quantity: number
): Promise<Product> {
	if (!Number.isInteger(quantity) || quantity <= 0) {
		throw new AppError('La cantidad debe ser un entero positivo', 400, 'INVALID_QUANTITY');
	}

	const product = await repo.findById(productId);
	if (!product) {
		throw new AppError('Producto no encontrado', 404, 'PRODUCT_NOT_FOUND');
	}

	if (product.stock < quantity) {
		throw new AppError('Stock insuficiente', 409, 'OUT_OF_STOCK');
	}

	const nextStock = product.stock - quantity;
	await repo.updateStock(product.id, nextStock);

	return { ...product, stock: nextStock };
}
```

```ts title="src/routes/products.routes.ts"
import { json, parseJsonBody } from '../lib/http';
import { createD1ProductRepo } from '../repositories/products.repo';
import { reserveStock } from '../services/products.service';

export async function handleReserveStock(
	request: Request,
	db: D1Database,
	productId: string
): Promise<Response> {
	const body = (await parseJsonBody(request)) as { quantity?: unknown };
	const repo = createD1ProductRepo(db);
	const updated = await reserveStock(repo, productId, Number(body?.quantity));
	return json({ product: updated });
}
```

## Explicación del código

1. `ProductRepository`: define un contrato independiente de D1.
2. `reserveStock`: contiene exclusivamente las reglas de negocio (cantidad entera positiva, producto existente, stock suficiente) sin mencionar `Request`, `Response` ni SQL.
3. `handleReserveStock`: es un adaptador delgado que conecta HTTP con la lógica de dominio.

## Aplicación práctica

Gracias a esta separación, puedes llamar a `reserveStock()` desde un endpoint REST, desde un formulario de Astro o desde un test unitario con un repositorio en memoria (`Map`) en menos de 1 milisegundo.

## Errores habituales

- **Devolver `Response.json(...)` desde un servicio**: impide reutilizar el servicio fuera de HTTP y complica los tests unitarios.
- **Sobrecargar de abstracciones innecesarias**: no necesitas 8 capas; con `routes`, `services` y `repositories` es suficiente para la gran mayoría de APIs.

## Buenas prácticas

- Mantén los precios en céntimos enteros (`priceCents`) para evitar errores de punto flotante.
- Valida invariantes críticas (como stock suficiente) en la capa de servicio y, cuando sea necesario, usa restricciones SQL atómicas en D1 (`UPDATE ... WHERE stock >= ?`).

## Ejercicio propuesto

Escribe una prueba unitaria en memoria para `reserveStock` creando un `ProductRepository` falso respaldado por un simple objeto JavaScript. Comprueba tres casos: reserva válida (`200`), cantidad negativa (`INVALID_QUANTITY`) y stock insuficiente (`OUT_OF_STOCK`).

## Resumen

Separar endpoints HTTP, reglas de negocio y repositorios de datos te da Workers más limpios, fáciles de testear, reutilizables entre triggers y preparados para crecer sin reescribir la aplicación.

## Documentación oficial

- [Buenas prácticas de arquitectura en Workers](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
