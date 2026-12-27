---
title: Seguridad de bases de datos en D1
description: Protege tus datos en Cloudflare D1 usando consultas parametrizadas, allowlists para ORDER BY, restricciones de esquema y menor privilegio.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 11
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Eliminar cualquier posibilidad de inyección SQL en Cloudflare D1.
- Reforzar la integridad directamente en el esquema SQLite (`NOT NULL`, `UNIQUE`, `CHECK`, `FOREIGN KEY`).

## Explicación técnica

Aunque D1 utiliza SQLite y no permite ejecutar comandos arbitrarios del sistema operativo, una inyección SQL sigue permitiendo leer tablas privadas (`users`, `sessions`), alterar precios o borrar registros completos.

## Ejemplo de código

Comparativa directa entre código vulnerable y código seguro:

```ts title="src/repositories/safe-queries.ts"
// ❌ VULNERABLE: concatenación de entrada del usuario
// await db.prepare(`SELECT * FROM users WHERE email = '${email}'`).first();

// ✅ SEGURO: consulta preparada con .bind()
export async function findUserByEmail(db: D1Database, email: string) {
	return db
		.prepare('SELECT id, name, email, role FROM users WHERE email = ?')
		.bind(email.trim().toLowerCase())
		.first();
}

// ✅ SEGURO: columnas dinámicas mapeadas por allowlist
const ORDER_MAP: Record<string, string> = {
	newest: 'created_at DESC',
	oldest: 'created_at ASC',
	title: 'title ASC',
};

export async function listNotesSorted(db: D1Database, userId: string, sortKey: string) {
	const orderClause = ORDER_MAP[sortKey] ?? 'created_at DESC';
	return db
		.prepare(
			`SELECT id, title, created_at FROM notes WHERE user_id = ? ORDER BY ${orderClause} LIMIT 50`
		)
		.bind(userId)
		.all();
}
```

## Explicación del código

1. `.bind(...)`: separa el código SQL de los datos del usuario para que SQLite nunca interprete caracteres como `'` o `;` como sintaxis SQL.
2. `ORDER_MAP`: la única parte interpolada en la cadena SQL proviene de un diccionario estático controlado por el desarrollador.

## Aplicación práctica

Realiza una búsqueda periódica en tu repositorio antes de desplegar:

```bash
grep -rn "prepare(\`" src/
```

Y revisa manualmente cada sentencia que use template literals para confirmar que no interpola entradas del usuario.

## Errores habituales

- **Usar `db.exec()` con datos del usuario**: `exec()` está pensado solo para scripts internos/migraciones, nunca para peticiones HTTP.
- **No restringir campos actualizables en un `UPDATE` dinámico**.

## Buenas prácticas

- Usa `.prepare().bind()` en el 100 % de las consultas de aplicación.
- Evita `SELECT *` para no exponer accidentalmente columnas sensibles (`password_hash`).

## Ejercicio propuesto

Audita un repositorio D1 de ejemplo y sustituye cualquier `SELECT *` o interpolación de query parameters por selección explícita de columnas y `.bind()`.

## Resumen

La seguridad en D1 se garantiza combinando sentencias preparadas (`.bind()`), allowlists para identificadores dinámicos, selección explícita de columnas y restricciones SQLite estrictas.

## Documentación oficial

- [Sentencias preparadas en D1](https://developers.cloudflare.com/d1/worker-api/prepared-statements/)
