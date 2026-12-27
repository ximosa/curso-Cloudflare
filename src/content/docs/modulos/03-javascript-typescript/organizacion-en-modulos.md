---
title: Organización del código en módulos
description: Estructura un Worker profesional en módulos cohesivos (rutas, utilidades, repositorios y tipos) para facilitar su mantenimiento y crecimiento.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 11
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Dividir un Worker creciente en módulos ES claros y cohesivos.
- Evitar importaciones circulares y archivos gigantes difíciles de depurar.
- Reutilizar helpers de respuesta, validación y logging entre rutas.

## Explicación técnica

`esbuild` (integrado en Wrangler) realiza *tree-shaking* y empaqueta todos tus módulos ES en un único bundle eficiente al desplegar. Por tanto, dividir el código en múltiples archivos limpios **no penaliza el rendimiento** en producción y mejora enormemente la mantenibilidad.

## Conceptos fundamentales

Estructura recomendada para una API REST de tamaño medio:

```text
src/
├── index.ts                # Entrypoint: middleware global + router
├── types.ts                # Interfaces de dominio compartidas
├── lib/
│   ├── errors.ts           # AppError y handleError
│   ├── http.ts             # json(), parseJsonBody(), corsHeaders()
│   └── validate.ts         # Funciones o esquemas de validación
├── repositories/
│   └── notes.repo.ts       # Acceso a D1 / KV / R2
├── services/
│   └── notes.service.ts    # Reglas de negocio
└── routes/
    └── notes.routes.ts     # Handlers HTTP por recurso
```

## Ejemplo de código

Ejemplo de helper HTTP reutilizable y ruta modular:

```ts title="src/lib/http.ts"
import { AppError } from './errors';

export function json<T>(data: T, status = 200, headers: HeadersInit = {}): Response {
	return Response.json(data, { status, headers });
}

export async function parseJsonBody(request: Request): Promise<unknown> {
	const contentType = request.headers.get('Content-Type') ?? '';
	if (!contentType.includes('application/json')) {
		throw new AppError('Content-Type debe ser application/json', 415, 'UNSUPPORTED_MEDIA_TYPE');
	}
	try {
		return await request.json();
	} catch {
		throw new AppError('El cuerpo JSON no es válido', 400, 'INVALID_JSON');
	}
}
```

```ts title="src/routes/health.routes.ts"
import { json } from '../lib/http';

export function handleHealth(): Response {
	return json({ status: 'ok', timestamp: new Date().toISOString() });
}
```

## Explicación del código

1. `parseJsonBody`: evita repetir `try/catch` y comprobación de `Content-Type` en cada ruta `POST`/`PUT`/`PATCH`.
2. Cada archivo tiene una sola responsabilidad clara y dependencias explícitas.

## Aplicación práctica

Aplica la regla práctica: cuando un archivo supera las ~200 líneas o empieza a mezclar dos recursos distintos, extrae cada recurso a su propio módulo bajo `routes/`, `services/` y `repositories/`.

## Errores habituales

- **Importaciones circulares**: `routes/a.ts` importa de `services/b.ts` que importa de `routes/a.ts`. Mantén siempre una dirección clara (`index → routes → services → repositories`).
- **Archivos `utils.ts` infinitos**: agrupa utilidades por dominio (`http.ts`, `crypto.ts`, `validation.ts`).

## Buenas prácticas

- Usa importaciones explícitas (`import type` para tipos).
- Mantén `index.ts` como un mapa legible de alto nivel.

## Ejercicio propuesto

Divide un Worker sencillo de notas en tres archivos (`index.ts`, `lib/http.ts` y `routes/notes.routes.ts`) y comprueba que `npx tsc --noEmit` y `npx wrangler deploy --dry-run` pasan sin errores.

## Resumen

Organizar tu Worker en módulos ES pequeños y con responsabilidades separadas no añade sobrecoste en producción gracias al bundling de `esbuild`, y hace tu proyecto escalable y fácil de probar.

## Documentación oficial

- [Bundling y módulos en Wrangler](https://developers.cloudflare.com/workers/wrangler/bundling/)
