---
title: Diferencias entre servidor tradicional, función serverless y Worker
description: Compara arquitectura, arranque en frío, escalado, costes y casos de uso entre un servidor VPS, una función FaaS y un Cloudflare Worker.
module: Introducción a Cloudflare Workers
moduleNumber: 1
moduleSlug: 01-introduccion
order: 3
level: Inicial
duration: 14 min
---

## Objetivos de aprendizaje

- Contrastar de forma objetiva un servidor tradicional (VPS/contenedor), una función serverless clásica (FaaS) y un Cloudflare Worker.
- Comprender por qué los *cold starts* son sustancialmente menores en V8 Isolates que en contenedores.
- Elegir la plataforma correcta según los requisitos técnicos de cada proyecto.

## Explicación técnica

No todas las plataformas sin servidor funcionan igual por dentro. Al elegir dónde desplegar un backend web, conviene distinguir tres modelos arquitectónicos principales.

| Criterio | Servidor tradicional (VPS / Docker) | Función serverless (FaaS / Lambda) | Cloudflare Worker |
| :-- | :-- | :-- | :-- |
| **Unidad de aislamiento** | Máquina virtual o contenedor | Contenedor / microVM | V8 Isolate |
| **Arranque en frío** | No aplica (siempre encendido) | Decenas a cientos de ms | ~0 ms – pocos ms |
| **Distribución** | 1 o pocas regiones configuradas | Normalmente regional | Red global en cientos de nodos |
| **Escalado** | Manual o autoescalado lento | Automático con límites de concurrencia | Automático e inmediato |
| **Estado en disco local** | Sí (efímero o persistente) | Temporal `/tmp` | No (usar KV, D1, R2 o DO) |
| **Límite de ejecución** | Ilimitado | Segundos a 15 minutos | Orientado a CPU corta (I/O larga permitida) |
| **Mantenimiento** | SO, parches, TLS, proxy inverso | Runtime y permisos IAM | Mínimo (`wrangler.jsonc`) |
| **Coste en reposo** | Pago mensual fijo | 0 € (según uso) | 0 € (plan gratuito amplio) |

## Conceptos fundamentales

- **Cold start (arranque en frío)**: tiempo necesario para inicializar una nueva instancia cuando no hay ninguna caliente para atender la petición.
- **CPU time vs Wall-clock time**: en Workers pagas y tienes límite sobre el tiempo real de CPU que usa tu código, no sobre el tiempo que pasa esperando una respuesta de red (`await fetch(...)` o una consulta a D1).
- **Concurrencia**: un servidor Node.js maneja muchas conexiones en un proceso; un Worker escala automáticamente ejecutando miles de isolates en paralelo entre servidores de Cloudflare.

## Ejemplo de código

Este handler muestra cómo un Worker puede actuar como orquestador ligero esperando múltiples operaciones de I/O sin consumir tiempo de CPU mientras espera:

```ts title="src/index.ts"
export default {
	async fetch(): Promise<Response> {
		// Dos llamadas HTTP concurrentes en paralelo (bajo consumo de CPU)
		const [estadoA, estadoB] = await Promise.all([
			fetch('https://example.com', { method: 'HEAD' }),
			fetch('https://www.cloudflare.com', { method: 'HEAD' }),
		]);

		return Response.json({
			servicioA: estadoA.status,
			servicioB: estadoB.status,
			nota: 'El tiempo de espera de red no consume presupuesto de CPU.',
		});
	},
} satisfies ExportedHandler;
```

## Explicación del código

1. `Promise.all(...)` lanza ambas peticiones `HEAD` al mismo tiempo, reduciendo la latencia total al máximo de las dos en lugar de la suma.
2. Mientras Cloudflare espera las respuestas de red, el isolate no acumula milisegundos de CPU facturable.
3. En un VPS siempre encendido pagarías por los recursos reservados incluso durante la noche sin tráfico; en Workers, si nadie llama al endpoint, no hay consumo.

## Aplicación práctica

- **Usa un VPS / contenedor** si necesitas procesos largos continuos (transcodificación de vídeo con `ffmpeg`, entrenamiento de modelos, extensiones nativas C++ incompatibles con WebAssembly o bases de datos propias autoalojadas).
- **Usa funciones serverless clásicas** si tu infraestructura completa ya vive dentro de una nube concreta (VPC privada, RDS, colas internas con IAM).
- **Usa Cloudflare Workers** para APIs web modernas, SSR con Astro/Next/React Router, webhooks, proxies, middleware HTTP, aplicaciones con D1/KV/R2 y cualquier backend que busque baja latencia y mantenimiento mínimo.

## Errores habituales

- **Intentar migrar un binario nativo o servidor Express enorme tal cual**: Workers está optimizado para estándares web, no para procesos daemon pesados.
- **Confundir duración total con tiempo de CPU**: un endpoint que espera 800 ms a una API externa puede haber usado menos de 2 ms de CPU.

## Buenas prácticas

- Evalúa tus dependencias antes de migrar: prioriza librerías compatibles con Web Standards (`fetch`, `Web Crypto`, `Streams`).
- Mantén tareas pesadas fuera del ciclo síncrono de petición HTTP.

## Ejercicio propuesto

Piensa en tres aplicaciones reales que hayas construido o quieras construir. Escribe una tabla breve indicando para cada una si encaja mejor en VPS, FaaS o Workers, justificando la decisión por: latencia, persistencia, dependencias y patrón de tráfico.

## Resumen

Los servidores tradicionales ofrecen control total a cambio de operación continua; las funciones FaaS eliminan el servidor con cold starts de contenedor; los Cloudflare Workers reducen el aislamiento a V8 Isolates distribuidos globalmente con arranque casi instantáneo.

## Documentación oficial

- [Límites de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/limits/)
- [Precios de Cloudflare Workers](https://developers.cloudflare.com/workers/platform/pricing/)
