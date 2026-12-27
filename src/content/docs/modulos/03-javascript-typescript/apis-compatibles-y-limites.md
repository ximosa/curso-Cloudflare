---
title: APIs compatibles y limitaciones del runtime
description: Revisa el catálogo de Web APIs nativas soportadas en Cloudflare Workers (Streams, Cache, Crypto, TextEncoder) y sus restricciones prácticas.
module: JavaScript y TypeScript en Workers
moduleNumber: 3
moduleSlug: 03-javascript-typescript
order: 3
level: Inicial
duration: 12 min
---

## Objetivos de aprendizaje

- Conocer las principales Web APIs disponibles de forma nativa en `workerd`.
- Identificar qué APIs están limitadas o deshabilitadas por razones de seguridad o arquitectura.
- Aplicar `TransformStream` o `ReadableStream` para procesar respuestas sin saturar la memoria.

## Explicación técnica

El runtime de Cloudflare Workers implementa gran parte del estándar web moderno, lo que significa que el conocimiento que ya tienes del navegador se aplica directamente al backend.

## Conceptos fundamentales

APIs nativas destacadas:
- **HTTP y URL**: `fetch`, `Request`, `Response`, `Headers`, `URL`, `URLSearchParams`, `FormData`.
- **Streams**: `ReadableStream`, `WritableStream`, `TransformStream`, `CompressionStream`.
- **Datos y texto**: `TextEncoder`, `TextDecoder`, `atob`, `btoa`, `structuredClone`, `AbortController`.
- **Seguridad**: `crypto.randomUUID()`, `crypto.getRandomValues()`, `crypto.subtle`.
- **Plataforma Cloudflare**: `caches.default` (Cache API), `HTMLRewriter`, `WebSocketPair`.

Limitaciones importantes:
- **`eval()` y `new Function()`** están bloqueados por seguridad.
- **Límite de memoria por isolate** (~128 MB) y **límite de subrequests** por invocación (varía según plan).
- **Timers (`setTimeout`)** solo funcionan dentro del ciclo de vida activo de una petición o `waitUntil`.

## Ejemplo de código

Ejemplo de compresión estándar en streaming usando `CompressionStream` sin librerías externas:

```ts title="src/index.ts"
export default {
	async fetch(): Promise<Response> {
		const payload = JSON.stringify({
			items: Array.from({ length: 200 }, (_, i) => ({
				id: i + 1,
				nombre: `Producto ${i + 1}`,
			})),
		});

		const stream = new Blob([payload])
			.stream()
			.pipeThrough(new CompressionStream('gzip'));

		return new Response(stream, {
			headers: {
				'Content-Type': 'application/json; charset=utf-8',
				'Content-Encoding': 'gzip',
			},
		});
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `new Blob([payload]).stream()`: convierte el texto en un `ReadableStream`.
2. `pipeThrough(new CompressionStream('gzip'))`: comprime los bytes sobre la marcha sin duplicar el buffer completo en memoria.
3. Cloudflare suele negociar compresión automática en el borde, por lo que `CompressionStream` resulta especialmente útil al enviar datos comprimidos hacia almacenamiento (R2) o APIs externas.

## Aplicación práctica

También puedes usar `AbortSignal.timeout(ms)` en llamadas `fetch` salientes para evitar que una API lenta deje colgado tu Worker.

## Errores habituales

- **Usar librerías que llaman internamente a `eval()` o `new Function()`**: fallarán en tiempo de ejecución en producción.
- **Cargar respuestas enormes con `await response.arrayBuffer()`**: usa `.body` como stream siempre que reenvíes archivos o JSON muy grandes.

## Buenas prácticas

- Consulta la tabla de Runtime APIs antes de añadir dependencias externas.
- Usa `AbortSignal.timeout()` al consumir servicios de terceros.

## Ejercicio propuesto

Crea un endpoint que consulte una URL externa (por ejemplo `https://example.com`) usando `fetch` con `signal: AbortSignal.timeout(3000)` y devuelva el tamaño en bytes de la respuesta leyendo el stream o `Content-Length`.

## Resumen

Workers soporta de forma nativa las principales APIs web modernas (HTTP, Streams, Web Crypto, Compression, Cache API y HTMLRewriter). Conocer qué está incluido y evitar `eval()` o cargas completas en memoria garantiza código rápido y seguro.

## Documentación oficial

- [Catálogo de Runtime APIs](https://developers.cloudflare.com/workers/runtime-apis/)
- [Streams API en Workers](https://developers.cloudflare.com/workers/runtime-apis/streams/)
