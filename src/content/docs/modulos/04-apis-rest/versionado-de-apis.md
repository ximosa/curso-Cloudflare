---
title: Versionado de APIs REST
description: Aprende a evolucionar tus APIs en Cloudflare Workers sin romper clientes existentes mediante versionado por URL, políticas de deprecación y compatibilidad hacia atrás.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 12
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Decidir qué cambios requieren una nueva versión de API y cuáles son retrocompatibles.
- Organizar rutas `/api/v1/...` y `/api/v2/...` de forma limpia en tu Worker.
- Anunciar endpoints obsoletos con las cabeceras estándar `Deprecation` y `Sunset`.

## Explicación técnica

Cuando un frontend móvil, una integración externa o un segundo sitio web depende de tu API, cambiar el nombre de una propiedad JSON o eliminar un endpoint rompe la aplicación en producción. El versionado explícito por ruta (`/api/v1/`) es la estrategia más clara, cacheable y fácil de depurar para la mayoría de proyectos web.

## Conceptos fundamentales

- **Cambios retrocompatibles (NO requieren v2)**: añadir un nuevo endpoint, añadir un campo opcional a la entrada o un campo adicional a la salida JSON.
- **Cambios incompatibles (*breaking changes*, SÍ requieren v2)**: eliminar un campo, renombrar propiedades, cambiar tipos (`string` → `number`) o cambiar códigos de error esperados.

## Ejemplo de código

```ts title="src/index.ts"
export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/api/v1/products') {
			return Response.json(
				{ data: [{ id: '1', name: 'Teclado', price: 79.9 }] },
				{
					headers: {
						Deprecation: 'true',
						Sunset: 'Wed, 30 Jun 2027 23:59:59 GMT',
						Link: '</api/v2/products>; rel="successor-version"',
					},
				}
			);
		}

		if (url.pathname === '/api/v2/products') {
			return Response.json({
				data: [{ id: '1', name: 'Teclado', priceCents: 7990, currency: 'EUR' }],
			});
		}

		return Response.json({ error: 'No encontrado' }, { status: 404 });
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `/api/v1/products` sigue funcionando para clientes antiguos pero añade `Deprecation`, `Sunset` y `Link` indicando la ruta sucesora.
2. `/api/v2/products` introduce el nuevo formato económico (`priceCents` + `currency`) sin afectar a quienes aún consumen `v1`.

## Aplicación práctica

Organiza tus archivos en `src/routes/v1/` y `src/routes/v2/` compartiendo siempre la misma capa `services/` y `repositories/` siempre que las reglas de negocio sigan siendo válidas.

## Errores habituales

- **Duplicar toda la lógica de negocio al crear `v2`**: solo cambia la capa de serialización/rutas; reutiliza servicios.
- **Crear `v2` por cambios menores compatibles**: multiplica el coste de mantenimiento innecesariamente.

## Buenas prácticas

- Comienza tu primera API pública directamente con `/api/v1/`.
- Comunica fechas de retirada (`Sunset`) con antelación suficiente y registra en logs qué clientes aún invocan `v1`.

## Ejercicio propuesto

Crea dos endpoints `/api/v1/users` y `/api/v2/users` que compartan el mismo array de servicio pero devuelvan `fullName` en `v1` y `{ firstName, lastName }` en `v2`, añadiendo la cabecera `Deprecation` a `v1`.

## Resumen

Prefija tus APIs públicas con `/api/v1/`, haz cambios aditivos siempre que puedas, y reserva `/api/v2/` para cambios incompatibles acompañados de cabeceras `Deprecation` y `Sunset`.

## Documentación oficial

- [Versionado y despliegues en Workers](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/)
