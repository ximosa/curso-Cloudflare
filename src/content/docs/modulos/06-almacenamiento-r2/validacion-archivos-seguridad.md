---
title: Validación de archivos y seguridad en R2
description: Protege tu sistema de subida de archivos validando magic bytes reales, límites de tamaño, nombres seguros, CORS y cuotas por usuario.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 9
level: Intermedio
duration: 13 min
---

## Objetivos de aprendizaje

- Validar la firma binaria (*magic bytes*) real de imágenes y PDFs, no solo `file.type` ni la extensión.
- Mitigar ataques de *path traversal*, XSS vía archivos subidos y agotamiento de cuota.

## Explicación técnica

El `Content-Type` y el nombre de archivo enviados por el navegador pueden falsificarse trivialmente en segundos (un archivo HTML malicioso renombrado a `foto.png`). Leer los primeros 12 bytes del archivo permite confirmar su formato binario real antes de guardarlo en R2.

## Ejemplo de código

```ts title="src/lib/file-signature.ts"
export type DetectedType =
	| { mime: 'image/png'; ext: 'png' }
	| { mime: 'image/jpeg'; ext: 'jpg' }
	| { mime: 'image/webp'; ext: 'webp' }
	| { mime: 'application/pdf'; ext: 'pdf' };

export function detectFileSignature(bytes: Uint8Array): DetectedType | null {
	if (bytes.length < 12) return null;

	// PNG: 89 50 4E 47 0D 0A 1A 0A
	if (
		bytes[0] === 0x89 &&
		bytes[1] === 0x50 &&
		bytes[2] === 0x4e &&
		bytes[3] === 0x47
	) {
		return { mime: 'image/png', ext: 'png' };
	}

	// JPEG: FF D8 FF
	if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
		return { mime: 'image/jpeg', ext: 'jpg' };
	}

	// WebP: RIFF....WEBP
	const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
	const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
	if (riff === 'RIFF' && webp === 'WEBP') {
		return { mime: 'image/webp', ext: 'webp' };
	}

	// PDF: %PDF-
	const pdf = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]);
	if (pdf === '%PDF-') {
		return { mime: 'application/pdf', ext: 'pdf' };
	}

	return null;
}
```

Uso sobre un `File`:

```ts title="src/lib/validate-upload.ts"
import { detectFileSignature } from './file-signature';

export async function validateUploadedFile(file: File, maxBytes: number) {
	if (file.size === 0 || file.size > maxBytes) {
		throw new Error('INVALID_SIZE');
	}
	const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
	const detected = detectFileSignature(header);
	if (!detected) {
		throw new Error('UNSUPPORTED_SIGNATURE');
	}
	return detected;
}
```

## Explicación del código

1. `file.slice(0, 12).arrayBuffer()`: lee únicamente los primeros 12 bytes del archivo sin cargar megabytes en memoria.
2. El `mime` y la extensión guardados en R2 provienen del detector de firma real, no de la petición del cliente.

## Aplicación práctica

Añade además estas capas defensivas:
- Autenticación obligatoria y rate limiting en el endpoint de subida.
- Cuota máxima de almacenamiento por usuario consultada en D1.
- Cabecera `X-Content-Type-Options: nosniff` en todas las respuestas de descarga.

## Errores habituales

- **Confiar solo en `file.name.endsWith('.png')` o `file.type === 'image/png'`**.
- **Servir archivos desconocidos con `Content-Type: text/html` en tu dominio principal**.

## Buenas prácticas

- Mantén siempre una lista blanca (*allowlist*) mínima de formatos soportados.
- Genera claves UUID sin usar jamás el nombre original como ruta.

## Ejercicio propuesto

Amplía `detectFileSignature` para reconocer también imágenes GIF (`GIF87a` / `GIF89a`) y escribe un test unitario pasando arrays de bytes falsos para verificar que los rechaza.

## Resumen

Validar firmas binarias (*magic bytes*), acotar tamaños, generar claves aleatorias y forzar cabeceras `nosniff` protege tu plataforma frente a la mayoría de ataques de subida de archivos.

## Documentación oficial

- [OWASP File Upload Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
