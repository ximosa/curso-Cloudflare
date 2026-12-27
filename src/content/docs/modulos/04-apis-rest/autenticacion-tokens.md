---
title: Autenticación mediante tokens Bearer
description: Protege endpoints REST en Cloudflare Workers validando tokens Bearer mediante comparación en tiempo constante con Web Crypto API.
module: Creación de APIs REST
moduleNumber: 4
moduleSlug: 04-apis-rest
order: 11
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Extraer y validar la cabecera `Authorization: Bearer <token>`.
- Comparar secretos en tiempo constante para mitigar ataques de temporización (*timing attacks*).
- Distinguir cuándo usar un API token estático (servicio a servicio) y cuándo sesiones/JWT por usuario.

## Explicación técnica

Para APIs internas, webhooks o integraciones servidor a servidor, la autenticación mediante **Bearer token** es sencilla y robusta. El cliente envía `Authorization: Bearer <token>` en cada petición sobre HTTPS, y el Worker comprueba que el hash del token coincide con el secreto esperado almacenado con `wrangler secret put`.

## Conceptos fundamentales

- **Comparación en tiempo constante**: en lugar de `token === env.API_TOKEN` (que puede filtrar información por diferencias de nanosegundos), comparamos sus hashes SHA-256 con `crypto.subtle.timingSafeEqual` (disponible en Workers).
- **No guardar tokens en la URL**: nunca uses `?api_key=secreto` porque queda registrado en logs, proxies e historial del navegador.

## Ejemplo de código

```ts title="src/lib/auth-token.ts"
import { AppError } from './errors';

async function sha256Bytes(value: string): Promise<Uint8Array> {
	const encoded = new TextEncoder().encode(value);
	const digest = await crypto.subtle.digest('SHA-256', encoded);
	return new Uint8Array(digest);
}

export async function timingSafeEqualStrings(a: string, b: string): Promise<boolean> {
	const [hashA, hashB] = await Promise.all([sha256Bytes(a), sha256Bytes(b)]);
	return crypto.subtle.timingSafeEqual(hashA, hashB);
}

export async function requireBearerToken(
	request: Request,
	expectedToken: string | undefined
): Promise<void> {
	if (!expectedToken) {
		throw new Error('Falta configurar el secreto API_TOKEN');
	}

	const header = request.headers.get('Authorization');
	if (!header || !header.startsWith('Bearer ')) {
		throw new AppError('Token de autorización requerido', 401, 'UNAUTHORIZED');
	}

	const provided = header.slice('Bearer '.length).trim();
	if (!provided) {
		throw new AppError('Token de autorización vacío', 401, 'UNAUTHORIZED');
	}

	const isValid = await timingSafeEqualStrings(provided, expectedToken);
	if (!isValid) {
		throw new AppError('Token inválido', 401, 'INVALID_TOKEN');
	}
}
```

## Explicación del código

1. `sha256Bytes`: normaliza ambas cadenas a exactamente 32 bytes antes de compararlas, evitando revelar la longitud del secreto.
2. `crypto.subtle.timingSafeEqual`: extensión segura disponible en `workerd` para comparar arrays binarios en tiempo constante.
3. Si falta la cabecera o el token no coincide, lanza `401 Unauthorized` con un mensaje claro.

## Aplicación práctica

Para endpoints con múltiples usuarios o aplicaciones cliente distintas, guarda en D1 únicamente el **hash SHA-256** de cada API token junto con sus permisos (`scopes`), fecha de expiración y estado de revocación.

## Errores habituales

- **Imprimir la cabecera `Authorization` en `console.log`**: filtra credenciales en texto plano a los logs.
- **Usar un token único compartido para toda la aplicación frontend**: cualquier usuario puede leer el bundle JavaScript del navegador y extraerlo.

## Buenas prácticas

- Genera tokens con al menos 32 bytes aleatorios (`crypto.getRandomValues`).
- Usa siempre HTTPS y permite rotar o revocar tokens sin reiniciar el servicio.

## Ejercicio propuesto

Añade un middleware `withBearerAuth` que proteja todas las rutas que empiecen por `/api/admin/`, dejando públicas `/api/health` y `/api/public/*`.

## Resumen

La autenticación Bearer en Workers debe leer la cabecera `Authorization`, comparar tokens con hashes SHA-256 y `crypto.subtle.timingSafeEqual`, y mantener siempre las claves como secretos fuera del código fuente.

## Documentación oficial

- [Web Crypto API y timingSafeEqual en Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
