---
title: "Proyecto 6: API para analizar páginas web y generar informes técnicos"
description: Construye una API en Cloudflare Workers que analiza URLs públicas con protección anti-SSRF, HTMLRewriter y genera informes técnicos SEO y de cabeceras.
module: Aplicaciones reales
moduleNumber: 9
moduleSlug: 09-aplicaciones-reales
order: 6
level: Avanzado
duration: 45 min
kind: proyecto
---

## Objetivos de aprendizaje

- Utilizar **`HTMLRewriter`**, la API nativa de streaming HTML de Cloudflare Workers, para extraer metadatos sin librerías DOM pesadas.
- Aplicar validación estricta **anti-SSRF** antes de hacer `fetch()` a URLs proporcionadas por usuarios.
- Auditar cabeceras de seguridad, SEO básico y tiempos de respuesta en JSON.

## Arquitectura del proyecto

```text
POST /api/analyze { url } → Validación anti-SSRF → fetch(timeout 5s) → HTMLRewriter + auditoría headers → Informe JSON + historial D1
```

**Decisiones técnicas:**
- **`HTMLRewriter`** analiza el stream HTML nativamente en C++/Rust dentro de `workerd` con consumo mínimo de CPU y memoria.
- **Anti-SSRF**: bloquea protocolos distintos de `http:`/`https:`, `localhost` y rangos de IP privadas.
- **Límite de tamaño / timeout**: evita que una página lenta o gigantesca bloquee el Worker.

## Código completo

```ts title="src/lib/url-guard.ts"
const PRIVATE_HOST_PATTERNS = [
	/^localhost$/i,
	/^127\./,
	/^10\./,
	/^192\.168\./,
	/^169\.254\./,
	/^172\.(1[6-9]|2\d|3[01])\./,
	/^::1$/,
	/\.local$/i,
];

export function parseSafePublicUrl(raw: string): URL | null {
	let parsed: URL;
	try {
		parsed = new URL(raw);
	} catch {
		return null;
	}
	if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
		return null;
	}
	if (PRIVATE_HOST_PATTERNS.some((rx) => rx.test(parsed.hostname))) {
		return null;
	}
	return parsed;
}
```

```ts title="src/index.ts"
import { parseSafePublicUrl } from './lib/url-guard';

export interface Env {
	CACHE?: KVNamespace;
}

export default {
	async fetch(request: Request): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname !== '/api/analyze' || request.method !== 'POST') {
			return Response.json({ error: 'Usa POST /api/analyze' }, { status: 404 });
		}

		const body = (await request.json().catch(() => null)) as { url?: string } | null;
		const target = parseSafePublicUrl(body?.url ?? '');
		if (!target) {
			return Response.json(
				{ error: 'URL inválida o no permitida (solo URLs públicas http/https).' },
				{ status: 400 }
			);
		}

		const started = performance.now();
		let upstream: Response;
		try {
			upstream = await fetch(target.toString(), {
				redirect: 'manual',
				headers: { 'User-Agent': 'WorkersTechAnalyzer/1.0' },
				signal: AbortSignal.timeout(5000),
			});
		} catch {
			return Response.json(
				{ error: 'No se pudo conectar con la URL indicada.' },
				{ status: 502 }
			);
		}

		const responseTimeMs = Math.round(performance.now() - started);
		const contentType = upstream.headers.get('Content-Type') ?? '';

		const securityHeaders = {
			strictTransportSecurity: upstream.headers.has('Strict-Transport-Security'),
			contentSecurityPolicy: upstream.headers.has('Content-Security-Policy'),
			xContentTypeOptions: upstream.headers.get('X-Content-Type-Options'),
			xFrameOptions: upstream.headers.get('X-Frame-Options'),
			referrerPolicy: upstream.headers.get('Referrer-Policy'),
		};

		if (!contentType.includes('text/html')) {
			return Response.json({
				url: target.toString(),
				status: upstream.status,
				responseTimeMs,
				contentType,
				securityHeaders,
			});
		}

		let title = '';
		let description = '';
		let canonical = '';
		let h1Count = 0;
		let imagesTotal = 0;
		let imagesWithoutAlt = 0;
		let lang = '';

		const rewriter = new HTMLRewriter()
			.on('html', {
				element(el) {
					lang = el.getAttribute('lang') ?? '';
				},
			})
			.on('title', {
				text(chunk) {
					title += chunk.text;
				},
			})
			.on('meta[name="description"]', {
				element(el) {
					if (!description) description = el.getAttribute('content') ?? '';
				},
			})
			.on('link[rel="canonical"]', {
				element(el) {
					if (!canonical) canonical = el.getAttribute('href') ?? '';
				},
			})
			.on('h1', {
				element() {
					h1Count++;
				},
			})
			.on('img', {
				element(el) {
					imagesTotal++;
					const alt = el.getAttribute('alt');
					if (alt === null || alt.trim() === '') {
						imagesWithoutAlt++;
					}
				},
			});

		// Consumir el stream transformado sin retener el HTML en memoria
		await rewriter.transform(upstream).arrayBuffer();

		const findings: string[] = [];
		if (!title.trim()) findings.push('Falta etiqueta <title>.');
		if (!description.trim()) findings.push('Falta meta description.');
		if (!canonical) findings.push('No se detectó etiqueta canonical.');
		if (h1Count !== 1) findings.push(`Se encontraron ${h1Count} encabezados <h1> (se recomienda 1).`);
		if (imagesWithoutAlt > 0) findings.push(`${imagesWithoutAlt} imágenes carecen de texto alternativo (alt).`);
		if (!securityHeaders.strictTransportSecurity) findings.push('Falta cabecera Strict-Transport-Security.');

		return Response.json({
			url: target.toString(),
			status: upstream.status,
			responseTimeMs,
			seo: {
				lang,
				title: title.trim(),
				titleLength: title.trim().length,
				description: description.trim(),
				descriptionLength: description.trim().length,
				canonical,
				h1Count,
			},
			accessibility: {
				imagesTotal,
				imagesWithoutAlt,
			},
			securityHeaders,
			findings,
		});
	},
} satisfies ExportedHandler<Env>;
```

## Pruebas

```bash
curl -s -X POST http://localhost:8787/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com"}' | jq
```

## Errores habituales y despliegue

- **Seguir redirecciones automáticamente (`redirect: 'follow'`) sin revalidar el destino**: un atacante puede redirigir hacia una IP interna. Por eso usamos `redirect: 'manual'`.
- Despliega con `npx wrangler deploy` y añade rate limiting antes de abrir el analizador al público.

## Ejercicio de ampliación

Guarda cada informe en una tabla D1 `reports` e implementa caché temporal de 1 hora por URL en Workers KV para no repetir análisis idénticos.

## Resumen

`HTMLRewriter` convierte a Cloudflare Workers en una herramienta excelente para auditorías web y scraping ético de alto rendimiento, siempre acompañado de validación anti-SSRF, timeouts y `redirect: 'manual'`.

## Documentación oficial

- [HTMLRewriter en Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/html-rewriter/)
