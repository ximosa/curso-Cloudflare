---
title: Gestión segura de credenciales y contraseñas
description: Aplica hashing seguro de contraseñas con PBKDF2 y Web Crypto API, salt aleatorio por usuario y almacenamiento seguro de tokens en Cloudflare D1.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 3
level: Intermedio
duration: 14 min
---

## Objetivos de aprendizaje

- Almacenar contraseñas de forma segura usando Web Crypto API (`PBKDF2` + salt único) sin dependencias nativas.
- Guardar tokens de sesión y API keys únicamente como hashes SHA-256 en D1.

## Explicación técnica

Nunca guardes contraseñas en texto plano ni uses un hash rápido como SHA-256 directamente para contraseñas (un atacante puede probar miles de millones por segundo). En Workers, sin módulos C++ nativos, puedes usar **PBKDF2** nativo de `crypto.subtle` con salt aleatorio por usuario e iteraciones altas (ajustadas al presupuesto de CPU de tu plan).

## Ejemplo de código

```ts title="src/lib/password.ts"
const ITERATIONS = 100_000;
const KEY_LENGTH = 32; // 256 bits

function toBase64(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes));
}

function fromBase64(b64: string): Uint8Array {
	const bin = atob(b64);
	return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function hashPassword(password: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(password),
		'PBKDF2',
		false,
		['deriveBits']
	);

	const derived = await crypto.subtle.deriveBits(
		{
			name: 'PBKDF2',
			salt,
			iterations: ITERATIONS,
			hash: 'SHA-256',
		},
		keyMaterial,
		KEY_LENGTH * 8
	);

	return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const parts = stored.split('$');
	if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;

	const iterations = Number.parseInt(parts[1], 10);
	const salt = fromBase64(parts[2]);
	const expected = fromBase64(parts[3]);

	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(password),
		'PBKDF2',
		false,
		['deriveBits']
	);

	const derived = new Uint8Array(
		await crypto.subtle.deriveBits(
			{
				name: 'PBKDF2',
				salt,
				iterations,
				hash: 'SHA-256',
			},
			keyMaterial,
			expected.length * 8
		)
	);

	return crypto.subtle.timingSafeEqual(derived, expected);
}
```

## Explicación del código

1. `crypto.getRandomValues(new Uint8Array(16))`: genera un salt distinto para cada usuario aunque dos usuarios usen la misma contraseña.
2. El formato `pbkdf2$iteraciones$salt$hash` te permite aumentar el número de iteraciones en el futuro sin invalidar contraseñas existentes.
3. `crypto.subtle.timingSafeEqual`: evita fugas por temporización al verificar.

*(Para tokens aleatorios de sesión largos de 256 bits, sí es seguro y rápido guardar su hash SHA-256 en D1 porque no sufren ataques de diccionario.)*

## Aplicación práctica

Nota sobre CPU: 100.000 iteraciones de PBKDF2 funcionan correctamente en el límite estándar de `workerd` (comprueba el tiempo de CPU en tu plan específico antes de subir el valor).

## Errores habituales

- **Usar MD5, SHA-1 o SHA-256 simple para contraseñas de usuarios**.
- **Comparar contraseñas o hashes con `===` en lugar de `timingSafeEqual`**.
- **Usar `Math.random()` para generar tokens de sesión**: usa siempre `crypto.getRandomValues()` o `crypto.randomUUID()`.

## Buenas prácticas

- Aplica longitud mínima razonable (mínimo 8–10 caracteres) y nunca limites arbitrariamente caracteres especiales ni espacios.
- Guarda solo hashes de tokens de sesión en D1.

## Ejercicio propuesto

Añade un helper `generateSessionToken()` que devuelva un token aleatorio de 32 bytes en base64url y una función `hashToken(token)` con SHA-256 para guardar únicamente el hash en D1.

## Resumen

Web Crypto API te permite implementar hashing seguro (`PBKDF2` + salt aleatorio) y comparación en tiempo constante de forma nativa en Cloudflare Workers, sin paquetes nativos incompatibles.

## Documentación oficial

- [Web Crypto API en Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/)
