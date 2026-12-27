---
title: Uso de TypeScript en Cloudflare Workers
description: Configura TypeScript estricto con generación automática de tipos mediante wrangler types para evitar errores de bindings y APIs en tiempo de desarrollo.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 10
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Generar tipos exactos del runtime y bindings con `npx wrangler types`.
- Tipar handlers, parámetros de consulta D1 y respuestas JSON de extremo a extremo.
- Evitar `any` usando `unknown` y validación en tiempo de ejecución.

## Explicación técnica

Wrangler compila TypeScript automáticamente con `esbuild`, lo que es rapidísimo pero **no verifica errores de tipos**. Por eso es imprescindible mantener `tsconfig.json` con `"strict": true` y ejecutar `npx tsc --noEmit` en tu flujo de trabajo y CI.

Además, `wrangler types` lee tu `wrangler.jsonc` y genera `worker-configuration.d.ts` con la interfaz `Env` exacta de tus bindings (KV, D1, R2, Durable Objects y `vars`).

## Conceptos fundamentales

- **`npx wrangler types`**: sustituye la necesidad de instalar y mantener `@cloudflare/workers-types` manualmente en la mayoría de proyectos modernos.
- **`satisfies ExportedHandler<Env>`**: verifica la firma del Worker sin perder inferencia.
- **Type narrowing con `unknown`**: recuerda que TypeScript desaparece en tiempo de ejecución; lo que llega en `await request.json()` siempre debe validarse.

## Ejemplo de código

```bash
# Genera o actualiza worker-configuration.d.ts según wrangler.jsonc
npx wrangler types

# Verifica todos los errores de tipos sin generar archivos JS
npx tsc --noEmit
```

```ts title="src/index.ts"
interface UserRow {
	id: number;
	name: string;
	email: string;
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		if (url.pathname === '/api/users') {
			// env.DB ya está tipado gracias a worker-configuration.d.ts
			const { results } = await env.DB.prepare(
				'SELECT id, name, email FROM users LIMIT 20'
			).all<UserRow>();

			return Response.json({ users: results });
		}

		return Response.json({ error: 'No encontrado' }, { status: 404 });
	},
} satisfies ExportedHandler<Env>;
```

## Explicación del código

1. `.all<UserRow>()`: indica la forma esperada de cada fila devuelta por D1, habilitando autocompletado al transformar o serializar los resultados.
2. `Env` global generado por `wrangler types`: si eliminas o renombras `DB` en `wrangler.jsonc` y vuelves a ejecutar `npx wrangler types`, TypeScript detectará el fallo al instante.

## Aplicación práctica

Añade un script combinado en `package.json`:

```json title="package.json"
{
	"scripts": {
		"cf-typegen": "wrangler types",
		"typecheck": "tsc --noEmit",
		"check": "npm run cf-typegen && npm run typecheck"
	}
}
```

## Errores habituales

- **Confiar en que `as MiTipo` valida datos HTTP entrantes**: un cast (`as User`) no hace comprobación real; si falta una propiedad, tu código fallará en producción.
- **Olvidar ejecutar `wrangler types` tras añadir un binding**: TypeScript marcará la propiedad como inexistente en `Env`.

## Buenas prácticas

- Activa `"strict": true` desde el primer día.
- Usa `unknown` para JSON entrante y valídalo con funciones de guarda o una librería ligera (como `zod`).
- Comprueba que `npm run check` pasa sin errores antes de cada `deploy`.

## Ejercicio propuesto

Añade un nuevo binding de prueba o variable en `wrangler.jsonc`, ejecuta `npx wrangler types`, inspecciona el bloque `interface Env` dentro de `worker-configuration.d.ts` y valida tu código con `npx tsc --noEmit`.

## Resumen

Combinar `wrangler types` con `tsconfig.json` estricto y `tsc --noEmit` te protege frente a bindings mal nombrados, incompatibilidades de API y errores de contrato antes de desplegar.

## Documentación oficial

- [TypeScript en Cloudflare Workers](https://developers.cloudflare.com/workers/languages/typescript/)
- [Comando wrangler types](https://developers.cloudflare.com/workers/wrangler/commands/#types)
