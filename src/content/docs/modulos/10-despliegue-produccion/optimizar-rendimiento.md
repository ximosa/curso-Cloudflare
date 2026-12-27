---
title: Optimizar rendimiento en Cloudflare Workers
description: Reduce latencia, tiempo de CPU y tamaño de bundle aplicando paralelización, caché HTTP, streaming, índices SQL y Smart Placement.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 10
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Diagnosticar los cuellos de botella más comunes en un Worker (waterfalls, CPU, SQL sin índices, bundle pesado).
- Aplicar optimizaciones concretas medibles con `Server-Timing` y logs.

## Explicación técnica

El orden de impacto real al optimizar una aplicación en Workers suele ser:
1. **Evitar trabajo innecesario con caché** (Static Assets, `Cache-Control`, `caches.default`, KV read-through).
2. **Eliminar waterfalls de red** (`Promise.all`, `db.batch()`).
3. **Optimizar consultas D1** (índices compuestos, selección de columnas exactas, paginación).
4. **Usar streaming** en archivos R2 y respuestas HTML (`HTMLRewriter`).
5. **Reducir tamaño del bundle** evitando librerías pesadas o duplicadas.
6. **Evaluar Smart Placement** cuando el Worker hace varias llamadas secuenciales a un backend lejano.

## Ejemplo de código

Activar **Smart Placement** en `wrangler.jsonc` cuando tu Worker consulta un origen externo centralizado:

```jsonc title="wrangler.jsonc"
{
	"placement": {
		"mode": "smart"
	}
}
```

Y medir fases internas con `Server-Timing`:

```ts title="src/lib/timing.ts"
export async function measure<T>(label: string, fn: () => Promise<T>) {
	const start = performance.now();
	const value = await fn();
	const dur = (performance.now() - start).toFixed(2);
	return { value, metric: `${label};dur=${dur}` };
}
```

## Explicación del código

1. `placement.mode: "smart"`: Cloudflare analiza automáticamente desde dónde responde más rápido tu Worker si depende de bases de datos o APIs en una región concreta.
2. `measure(...)`: genera métricas estándar legibles en Chrome DevTools sin instalar agentes pesados.

## Aplicación práctica

Inspecciona el tamaño del bundle cada vez que añadas una dependencia npm ejecutando `npx wrangler deploy --dry-run`.

## Errores habituales

- **Optimizar micro-detalles de sintaxis JS mientras el endpoint realiza 4 consultas SQL secuenciales sin índice**.

## Buenas prácticas

- Mide antes y después de optimizar.
- Prefiere Web APIs nativas frente a librerías npm grandes.

## Ejercicio propuesto

Envuelve una consulta D1 y un `fetch` en `measure(...)` e incluye ambas métricas en la cabecera `Server-Timing` de la respuesta HTTP.

## Resumen

La máxima velocidad en Workers proviene de cachear agresivamente lo público, paralelizar I/O, indexar SQL, usar streaming y mantener el bundle ligero.

## Documentación oficial

- [Smart Placement en Workers](https://developers.cloudflare.com/workers/configuration/smart-placement/)
- [Límites y rendimiento](https://developers.cloudflare.com/workers/platform/limits/)
