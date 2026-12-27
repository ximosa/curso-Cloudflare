---
title: Gestión segura de CORS
description: Evita errores críticos de configuración CORS (reflexión ciega de Origin, wildcard con credenciales, preflights sin protección) en APIs de Workers.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 9
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Auditar configuraciones CORS para detectar errores que comprometen APIs con cookies o tokens.
- Gestionar orígenes permitidos dinámicamente por entorno (`ALLOWED_ORIGINS`).

## Explicación técnica

CORS nunca sustituye a la autenticación: **curl y scripts de servidor ignoran CORS completamente**. Su función es impedir que una web maliciosa abierta en el navegador de un usuario lea datos privados de tu API usando su sesión.

## Ejemplo de código

```ts title="src/lib/cors-policy.ts"
export function parseAllowedOrigins(raw: string | undefined): Set<string> {
	return new Set(
		(raw ?? '')
			.split(',')
			.map((o) => o.trim())
			.filter(Boolean)
	);
}

export function applyStrictCors(
	request: Request,
	response: Response,
	allowedOrigins: Set<string>
): Response {
	const origin = request.headers.get('Origin');
	if (!origin || !allowedOrigins.has(origin)) {
		return response;
	}

	const out = new Response(response.body, response);
	out.headers.set('Access-Control-Allow-Origin', origin);
	out.headers.set('Access-Control-Allow-Credentials', 'true');
	out.headers.append('Vary', 'Origin');
	return out;
}
```

## Explicación del código

1. Comparación exacta con `Set.has(origin)`: evita fallos clásicos de regex (como `origin.includes('midominio.com')`, que dejaría pasar `https://midominio.com.atacante.com`).
2. `Vary: Origin`: evita contaminación de caché entre distintos subdominios permitidos.

## Aplicación práctica

En `wrangler.jsonc`:
- Local/dev: `"ALLOWED_ORIGINS": "http://localhost:4321"`
- Producción: `"ALLOWED_ORIGINS": "https://www.midominio.com"`

## Errores habituales

- **Usar `.includes()` o `.endsWith()` para comprobar el origen**: fácilmente sorteable por dominios similares.
- **Permitir `http://localhost:4321` en la lista de producción**.

## Buenas prácticas

- Sirve frontend Astro y backend Worker bajo el mismo dominio siempre que sea posible.
- Revisa periódicamente los orígenes configurados en producción.

## Ejercicio propuesto

Prueba `parseAllowedOrigins` y `applyStrictCors` verificando que `https://app.midominio.com.evil.com` no recibe la cabecera `Access-Control-Allow-Origin`.

## Resumen

Una política CORS segura utiliza coincidencia exacta de origen por entorno, nunca refleja orígenes arbitrarios y añade siempre `Vary: Origin`.

## Documentación oficial

- [CORS y seguridad web en MDN](https://developer.mozilla.org/es/docs/Web/HTTP/CORS)
