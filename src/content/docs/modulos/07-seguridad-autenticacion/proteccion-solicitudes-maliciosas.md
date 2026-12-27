---
title: Protección frente a solicitudes maliciosas
description: Mitiga bots, abuso de formularios, SSRF y ataques de fuerza bruta en Cloudflare Workers usando Turnstile, honeypots y reglas defensivas.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 7
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Proteger formularios y endpoints públicos contra spam automatizado usando **Cloudflare Turnstile**.
- Reconocer y bloquear ataques **SSRF** (*Server-Side Request Forgery*) cuando tu Worker hace `fetch()` a URLs aportadas por usuarios.

## Explicación técnica

En Internet, cualquier formulario o endpoint público recibe tráfico automatizado en cuestión de horas. En el ecosistema Cloudflare puedes combinar:
1. **Cloudflare Turnstile**: alternativa respetuosa con la privacidad a reCAPTCHA que se valida en el Worker con una llamada `fetch`.
2. **WAF y reglas de firewall**: bloquean patrones obvios antes incluso de invocar tu Worker.
3. **Validación SSRF en servidor**: fundamental si tu API analiza URLs externas.

## Ejemplo de código

Verificación de token de **Cloudflare Turnstile** en el Worker:

```ts title="src/lib/turnstile.ts"
interface TurnstileVerifyResponse {
	success: boolean;
	'error-codes'?: string[];
}

export async function verifyTurnstile(
	token: string,
	secretKey: string,
	remoteIp: string | null
): Promise<boolean> {
	if (!token || token.length > 2048) {
		return false;
	}

	const form = new URLSearchParams();
	form.set('secret', secretKey);
	form.set('response', token);
	if (remoteIp) {
		form.set('remoteip', remoteIp);
	}

	const res = await fetch(
		'https://challenges.cloudflare.com/turnstile/v0/siteverify',
		{
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
			body: form.toString(),
			signal: AbortSignal.timeout(4000),
		}
	);

	if (!res.ok) return false;
	const data = (await res.json()) as TurnstileVerifyResponse;
	return data.success === true;
}
```

## Explicación del código

1. `secretKey`: siempre guardado con `wrangler secret put TURNSTILE_SECRET_KEY`.
2. `remoteIp`: se obtiene de `request.headers.get('CF-Connecting-IP')`.
3. `signal: AbortSignal.timeout(4000)`: protege el Worker si la verificación tardara más de lo esperado.

## Aplicación práctica

Combina Turnstile con un campo *honeypot* oculto (`website`) en formularios públicos y con rate limiting para frenar spam sin empeorar la experiencia de usuarios reales.

## Errores habituales

- **Mostrar el widget Turnstile en el navegador pero no validarlo en el Worker**: un bot envía el `POST` directo saltándose el HTML.

## Buenas prácticas

- Aplica validación *fail-closed*: si Turnstile no devuelve `success: true`, rechaza la petición con `403`.
- Para pruebas locales, usa las *testing keys* oficiales documentadas por Cloudflare.

## Ejercicio propuesto

Integra `verifyTurnstile` en un endpoint `POST /api/contact` rechazando peticiones con token ausente o inválido antes de escribir en D1 o enviar correo.

## Resumen

Combinar Cloudflare Turnstile, validación SSRF, límites de tamaño y reglas WAF mantiene tus endpoints públicos limpios de bots y solicitudes maliciosas.

## Documentación oficial

- [Validación server-side de Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/)
