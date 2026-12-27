---
title: Ejecutar, probar y depurar Workers
description: Aprende a probar endpoints con curl, inspeccionar tráfico en DevTools y escribir pruebas automatizadas fiables en el entorno real de Workers.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 8
level: Inicial
duration: 15 min
---

## Objetivos de aprendizaje

- Probar peticiones `GET`, `POST`, cabeceras y códigos de estado desde terminal.
- Utilizar las herramientas de depuración interactiva integradas en Wrangler.
- Comprender la estructura de pruebas automatizadas con Vitest y `@cloudflare/vitest-pool-workers`.

## Explicación técnica

Probar un Worker solo abriendo la URL en el navegador no es suficiente: las APIs REST requieren comprobar métodos `POST`/`PUT`/`DELETE`, cabeceras, errores `4xx` y respuestas JSON exactas. Wrangler además incluye soporte de depuración compatible con Chrome DevTools (breakpoints, inspección de variables y consola).

## Conceptos fundamentales

- **`curl -i`**: muestra tanto las cabeceras HTTP y el código de estado como el cuerpo de la respuesta.
- **DevTools en Wrangler**: al ejecutar `wrangler dev`, puedes pulsar la tecla `d` en la terminal para abrir las DevTools del Worker local.
- **Logs estructurados**: imprimir objetos JSON con `console.log(JSON.stringify({ ... }))` facilita el filtrado posterior en producción.

## Ejemplo de código

Pruebas rápidas desde terminal con `curl`:

```bash
# Inspeccionar cabeceras y código HTTP
curl -i http://localhost:8787/health

# Enviar una petición POST con cuerpo JSON
curl -i -X POST http://localhost:8787/api/items \
  -H "Content-Type: application/json" \
  -d '{"title": "Aprender Workers"}'

# Simular un preflight CORS (OPTIONS)
curl -i -X OPTIONS http://localhost:8787/api/items \
  -H "Origin: http://localhost:4321" \
  -H "Access-Control-Request-Method: POST"
```

Ejemplo de prueba unitaria limpia llamando directamente al handler `fetch`:

```ts title="test/index.test.ts"
import { describe, it, expect } from 'vitest';
import worker from '../src/index';

describe('Worker básico', () => {
	it('responde 200 en /health', async () => {
		const request = new Request('http://localhost:8787/health');
		const env = { APP_ENV: 'test' };
		const ctx = {
			waitUntil: () => {},
			passThroughOnException: () => {},
		} as unknown as ExecutionContext;

		const response = await worker.fetch(request, env, ctx);
		expect(response.status).toBe(200);

		const body = await response.json<{ status: string }>();
		expect(body.status).toBe('ok');
	});
});
```

## Explicación del código

1. `new Request(...)`: permite invocar `worker.fetch()` directamente en memoria sin levantar un servidor TCP.
2. `response.status` y `response.json()`: verifican tanto el contrato HTTP como la estructura de datos devuelta.
3. En proyectos con bindings reales (D1, KV, R2), `@cloudflare/vitest-pool-workers` ejecuta los tests dentro del propio runtime `workerd`.

## Aplicación práctica

Durante `npx wrangler dev`:
- Pulsa `d` para abrir DevTools y colocar `debugger;` o breakpoints en VS Code.
- Pulsa `x` para salir limpiamente del servidor.
- Comprueba siempre las rutas negativas (`400`, `401`, `404`), no solo el camino feliz (`200`).

## Errores habituales

- **No pasar `-H "Content-Type: application/json"` al probar POST con `curl`**: si tu Worker valida el `Content-Type`, fallará con `400` o `415`.
- **Probar solo con mocks falsos que no respetan SQLite o límites de KV**: usa el pool oficial de Vitest para Workers cuando interactúes con bindings.

## Buenas prácticas

- Guarda una colección de comandos `curl` o pruebas automatizadas en el repositorio.
- Comprueba los códigos de estado HTTP antes de dar por terminado un endpoint.
- Retira declaraciones `debugger;` antes de desplegar.

## Ejercicio propuesto

Añade un `console.log` estructurado dentro de tu Worker que registre `{ path, method, status }` y usa `curl -i` para probar una petición válida (`200`) y una inválida (`404`). Abre las DevTools pulsando `d` en `wrangler dev` y comprueba la salida.

## Resumen

Combinando `curl -i`, las DevTools integradas de Wrangler y pruebas unitarias sobre `worker.fetch()` puedes depurar cualquier ruta, cabecera o excepción con rapidez antes de desplegar.

## Documentación oficial

- [Testing en Cloudflare Workers](https://developers.cloudflare.com/workers/testing/vitest-integration/)
- [Depuración y DevTools en Wrangler](https://developers.cloudflare.com/workers/wrangler/commands/#dev)
