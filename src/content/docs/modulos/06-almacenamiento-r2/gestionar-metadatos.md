---
title: Gestionar metadatos en R2 y D1
description: Diferencia entre httpMetadata, customMetadata en R2 y metadatos relacionales en D1 para indexar, filtrar y servir archivos eficientemente.
module: Almacenamiento de archivos con R2
moduleNumber: 6
moduleSlug: 06-almacenamiento-r2
order: 7
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Configurar `httpMetadata` (`contentType`, `cacheControl`, `contentDisposition`) y `customMetadata` en R2.
- Consultar metadatos sin descargar el archivo mediante `bucket.head(key)`.
- Saber qué metadatos deben vivir en R2 y cuáles deben duplicarse en D1 para búsquedas.

## Explicación técnica

R2 permite adjuntar metadatos directamente a cada objeto, pero **no permite hacer consultas SQL** tipo `WHERE customMetadata.ownerId = 'u1'`. Por eso en aplicaciones reales se usa un enfoque dual:
- **En R2 (`httpMetadata`)**: propiedades necesarias para servir HTTP correctamente (`Content-Type`, `Cache-Control`).
- **En D1 (`files`)**: propietario, carpeta, etiquetas, descripción, tamaño, fecha y estado para búsquedas, filtros y permisos.

## Ejemplo de código

```ts title="src/routes/file-meta.ts"
export async function handleHeadFile(bucket: R2Bucket, key: string): Promise<Response> {
	const meta = await bucket.head(key);
	if (!meta) {
		return Response.json({ error: 'Archivo no encontrado' }, { status: 404 });
	}

	return Response.json({
		key: meta.key,
		size: meta.size,
		etag: meta.httpEtag,
		uploaded: meta.uploaded.toISOString(),
		httpMetadata: meta.httpMetadata ?? {},
		customMetadata: meta.customMetadata ?? {},
	});
}
```

Tabla SQL recomendada en D1:

```sql title="migrations/0002_files.sql"
CREATE TABLE files (
	id TEXT PRIMARY KEY,
	user_id TEXT NOT NULL,
	r2_key TEXT NOT NULL UNIQUE,
	original_name TEXT NOT NULL,
	mime_type TEXT NOT NULL,
	size_bytes INTEGER NOT NULL,
	created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
	FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX idx_files_user_created ON files (user_id, created_at DESC);
```

## Explicación del código

1. `bucket.head(key)`: lee exclusivamente los metadatos del objeto sin transferir el cuerpo binario.
2. `customMetadata`: admite únicamente pares clave-valor de texto (tamaño acotado, ideal para `originalName` o `checksum`).
3. La tabla `files` en D1 habilita búsquedas paginadas, filtrado por tipo MIME y cuotas de almacenamiento por usuario con SQL.

## Aplicación práctica

Para calcular cuánto espacio ocupa un usuario basta con `SELECT SUM(size_bytes) FROM files WHERE user_id = ?` en D1, en lugar de listar miles de objetos en R2.

## Errores habituales

- **Intentar usar `bucket.list()` para paginar o filtrar la galería de un usuario con millones de archivos**.
- **Guardar datos sensibles en `customMetadata` sin control de acceso**.

## Buenas prácticas

- Incluye `httpMetadata.contentType` siempre en cada `put()`.
- Usa D1 como índice principal para permisos, búsqueda y cuotas.

## Ejercicio propuesto

Amplía la tabla `files` con una columna `alt_text TEXT` para accesibilidad en imágenes y crea un endpoint `PATCH /api/files/:id` que actualice `alt_text` en D1 sin tocar el objeto en R2.

## Resumen

R2 almacena metadatos HTTP y personalizados ligeros junto al archivo (`head`/`put`), mientras D1 actúa como índice relacional para búsqueda, permisos y cuotas.

## Documentación oficial

- [Metadatos de objetos en R2](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/#r2object-definition)
