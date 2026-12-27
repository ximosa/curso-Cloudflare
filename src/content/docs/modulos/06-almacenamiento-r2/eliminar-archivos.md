---
title: Eliminar archivos en R2
description: Aprende a eliminar archivos individuales y por lotes en Cloudflare R2 manteniendo sincronizados los registros de metadatos en D1.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 6
level: Intermedio
duration: 10 min
---

## Objetivos de aprendizaje

- Borrar un objeto o múltiples objetos con `bucket.delete(key)` / `bucket.delete(keys)`.
- Mantener consistencia entre los metadatos de D1 y los objetos almacenados en R2.

## Explicación técnica

`bucket.delete()` acepta tanto una única clave (`string`) como un array de hasta 1.000 claves (`string[]`). Es una operación **idempotente**: borrar una clave que ya no existe no lanza error.

Por ello, cuando gestionas archivos con metadatos en D1, comprueba primero que el registro existe y pertenece al usuario antes de ejecutar el borrado en D1 y R2.

## Ejemplo de código

```ts title="src/services/files.service.ts"
export async function deleteUserFile(
	env: { DB: D1Database; MEDIA: R2Bucket },
	fileId: string,
	userId: string
): Promise<boolean> {
	// 1. Verificar propiedad y obtener la clave R2 real desde D1
	const row = await env.DB.prepare(
		'SELECT id, r2_key FROM files WHERE id = ? AND user_id = ?'
	)
		.bind(fileId, userId)
		.first<{ id: string; r2_key: string }>();

	if (!row) {
		return false;
	}

	// 2. Eliminar registro en D1 primero para evitar referencias rotas en la UI
	await env.DB.prepare('DELETE FROM files WHERE id = ? AND user_id = ?')
		.bind(fileId, userId)
		.run();

	// 3. Eliminar el objeto binario en R2
	await env.MEDIA.delete(row.r2_key);

	return true;
}
```

## Explicación del código

1. La comprobación de propiedad en D1 impide borrar archivos de otro usuario aunque adivine un identificador.
2. Borrar primero el metadato en D1 asegura que el usuario deja de ver enlaces rotos inmediatamente; si fallara la llamada puntual a R2, registra la clave huérfana para limpieza periódica.

## Aplicación práctica

Para limpiezas masivas (por ejemplo, al borrar una cuenta completa), recupera todas las claves `r2_key` del usuario y llama `await env.MEDIA.delete(keys)` en lotes.

## Errores habituales

- **Aceptar una clave `r2_key` arbitraria desde el cliente en `DELETE /api/files?key=...`**: permite borrar archivos ajenos.
- **Olvidar invalidar la caché CDN si el archivo era público con caché larga**: purga la URL o usa claves inmutables con UUID.

## Buenas prácticas

- Borra siempre por ID de base de datos, nunca por ruta directa proporcionada por el usuario.
- Programa una tarea de reconciliación si manejas volúmenes altos de borrados.

## Ejercicio propuesto

Implementa un helper `deleteExpiredFiles(env)` que seleccione hasta 100 registros de `files` con `expires_at < now`, elimine sus objetos con `env.MEDIA.delete(keys)` y borre sus filas en D1.

## Resumen

Eliminar archivos con seguridad requiere verificar propiedad en D1, usar claves inmutables y aprovechar el borrado por lotes idempotente de `bucket.delete()`.

## Documentación oficial

- [Referencia R2Bucket.delete()](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/#delete)
