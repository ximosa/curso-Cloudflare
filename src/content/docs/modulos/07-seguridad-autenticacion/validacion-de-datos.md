---
title: Validación de datos y prevención de ataques de entrada
description: Refuerza la validación de entradas en Cloudflare Workers contra XSS, inyección de cabeceras, prototype pollution y payloads excesivos.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 6
level: Intermedio
duration: 12 min
---

## Objetivos de aprendizaje

- Proteger tu Worker contra cuerpos JSON demasiado grandes, URLs peligrosas (`javascript:`) y contaminación de objetos.
- Escapar correctamente datos dinámicos cuando se rendericen en HTML o correos electrónicos.

## Explicación técnica

Validar no es solo comprobar que un campo no esté vacío; implica acotar formato, longitud, protocolo y destino de cada dato antes de procesarlo o devolverlo.

## Ejemplo de código

```ts title="src/lib/sanitize.ts"
export function isSafeHttpUrl(raw: string): boolean {
	try {
		const parsed = new URL(raw);
		return parsed.protocol === 'https:' || parsed.protocol === 'http:';
	} catch {
		return false;
	}
}

export function escapeHtml(input: string): string {
	return input
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export async function readBoundedText(request: Request, maxBytes: number): Promise<string> {
	const contentLength = Number(request.headers.get('Content-Length') ?? '0');
	if (contentLength > maxBytes) {
		throw new Error('PAYLOAD_TOO_LARGE');
	}

	const text = await request.text();
	const actualBytes = new TextEncoder().encode(text).byteLength;
	if (actualBytes > maxBytes) {
		throw new Error('PAYLOAD_TOO_LARGE');
	}
	return text;
}
```

## Explicación del código

1. `isSafeHttpUrl`: bloquea esquemas peligrosos como `javascript:alert(1)` o `data:text/html,...` en enlaces o redirecciones guardadas por usuarios.
2. `escapeHtml`: imprescindible al insertar texto de usuario dentro de plantillas HTML de correos electrónicos o respuestas HTML manuales.
3. `readBoundedText`: impide que un cliente malicioso omita `Content-Length` y envíe decenas de megabytes de texto para agotar la memoria.

## Aplicación práctica

Aplica `escapeHtml` siempre que generes un correo de notificación con el mensaje de un formulario de contacto, y `isSafeHttpUrl` siempre que valides URLs externas (como en el Proyecto 6 de analizador web).

## Errores habituales

- **Confiar en `Content-Length` como única comprobación de tamaño**: un atacante con `Transfer-Encoding: chunked` puede omitirlo.

## Buenas prácticas

- Permite solo protocolos `https:` y `http:` en URLs de usuario.
- Evita `eval`, `innerHTML` y construcción manual de HTML con datos sin escapar.

## Ejercicio propuesto

Añade una función `assertPublicUrl(raw)` que además de exigir `http:`/`https:`, bloquee `localhost`, `127.0.0.1`, `::1` y rangos privados (`10.`, `192.168.`, `172.16.`–`172.31.`) para mitigar ataques SSRF.

## Resumen

Combinar validación de esquema, límites reales de bytes, comprobación de protocolos URL y escape de HTML blinda tu API frente a los ataques de entrada más comunes.

## Documentación oficial

- [OWASP Input Validation Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html)
