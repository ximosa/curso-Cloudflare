---
title: Gestión de datos y buenas prácticas
description: Aplica buenas prácticas de seguridad, backups, retención, índices y rendimiento al operar datos persistentes en Cloudflare Workers.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 14
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Proteger datos persistentes mediante copias de seguridad, *Time Travel* y exportaciones.
- Evitar problemas de rendimiento (N+1 queries, falta de índices, ausencia de paginación).
- Cumplir principios básicos de privacidad y minimización de datos.

## Explicación técnica

Llevar una base de datos a producción implica pensar más allá del `INSERT` y `SELECT`: necesitas copias verificadas, una estrategia para borrar datos personales obsoletos, control de crecimiento de tablas y observabilidad de consultas lentas.

## Conceptos fundamentales

- **Time Travel en D1**: permite restaurar la base de datos a cualquier minuto reciente dentro de la ventana de retención de tu plan.
- **Exportación periódica**: `wrangler d1 export` genera un volcado SQL completo para respaldo externo o auditoría.
- **Minimización de datos**: no almacenes datos personales que tu aplicación no necesita.

## Ejemplo de código

Comandos de respaldo y recuperación en D1:

```bash
# Exportar esquema y datos a un archivo SQL local
npx wrangler d1 export curso-db --remote --output=backup-curso-db.sql

# Ver información y marca de tiempo actual de Time Travel
npx wrangler d1 time-travel info curso-db

# Restaurar a un timestamp específico (precaución en producción)
npx wrangler d1 time-travel restore curso-db --timestamp="2026-12-26T12:00:00Z"
```

## Explicación del código

1. `wrangler d1 export`: crea una copia portable que puedes archivar fuera de Cloudflare.
2. `wrangler d1 time-travel`: te salva ante borrados accidentales (`DELETE` sin `WHERE` o migraciones defectuosas).

## Aplicación práctica

Checklist antes de pasar una base de datos a producción:
- Índices creados para todas las consultas frecuentes.
- Consultas parametrizadas (`.bind()`) al 100 %.
- Paginación con límite máximo en todos los endpoints `GET`.
- Borrado o anonimización programada (*Cron Trigger*) para sesiones expiradas y logs antiguos.
- Separación estricta entre bases `staging` y `production`.

## Errores habituales

- **Ejecutar consultas N+1 dentro de un bucle `for` en el Worker**: usa un `JOIN`, `WHERE id IN (...)` o `db.batch()`.
- **No limpiar tablas de sesiones o tokens expirados**: crecen indefinidamente y ralentizan índices.

## Buenas prácticas

- Revisa `meta.rows_read` y `meta.rows_written` que devuelve D1 durante tus pruebas para detectar consultas ineficientes pronto.

## Ejercicio propuesto

Escribe una consulta SQL de limpieza para eliminar sesiones con `expires_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now')` y describe cómo la ejecutarías una vez al día con un Cron Trigger.

## Resumen

Una gestión responsable de datos combina consultas indexadas y parametrizadas, backups con `d1 export` / Time Travel, entornos aislados y limpieza periódica de registros caducados.

## Documentación oficial

- [Time Travel y backups en D1](https://developers.cloudflare.com/d1/reference/time-travel/)
- [Importar y exportar en D1](https://developers.cloudflare.com/d1/best-practices/import-export-data/)
