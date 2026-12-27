---
title: Cuándo utilizar KV, D1 o Durable Objects
description: Matriz de decisión práctica para elegir entre Workers KV, Cloudflare D1 y Durable Objects según consistencia, concurrencia y modelo de consultas.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 13
level: Avanzado
duration: 10 min
---

## Objetivos de aprendizaje

- Tomar decisiones de arquitectura de datos fundamentadas en menos de un minuto.
- Combinar distintos servicios de almacenamiento en una misma aplicación sin sobre-ingeniería.

## Explicación técnica

Elegir la base de datos incorrecta genera más fricción que casi cualquier decisión de frontend. Utiliza esta matriz comparativa para decidir con claridad:

| Requisito | Workers KV | Cloudflare D1 | Durable Objects |
| :-- | :-- | :-- | :-- |
| **Consultas SQL (`JOIN`, `GROUP BY`, filtros)** | No | Sí | Sí (aislado por objeto) |
| **Consistencia fuerte inmediata** | No (eventual) | Sí (en primaria) | Sí (instancia única) |
| **Lecturas globales ultrarrápidas** | Excelente | Buena (+ caché) | Depende de ubicación |
| **Escrituras concurrentes en la misma clave** | No recomendado | Con transacciones | Excelente |
| **WebSockets / presencia en tiempo real** | No | No | Nativo |
| **TTL automático por clave** | Sí | Manual / Cron | Alarmas (`setAlarm`) |
| **Ideal para…** | Config, flags, caché | SaaS, CRUD, blogs | Chats, locks, rate limit |

## Conceptos fundamentales

**Regla rápida de decisión:**
1. ¿Necesitas consultas SQL entre varias entidades? → **D1**.
2. ¿Es un valor de configuración, redirección o caché con pocas escrituras? → **KV**.
3. ¿Necesitas coordinación exacta en tiempo real o WebSockets entre clientes? → **Durable Objects**.
4. ¿Es un archivo binario (imagen, vídeo, PDF)? → **R2** (guardando metadatos en D1).

## Ejemplo de código

Arquitectura real híbrida en un SaaS pequeño:

- `env.DB` (D1): usuarios, proyectos, facturas y metadatos.
- `env.CACHE` (KV): configuración pública del sitio y planes cacheados.
- `env.MEDIA` (R2): avatares y adjuntos subidos por los usuarios.
- `env.RATE_LIMITER` (DO): contador exacto por usuario si necesitas cuotas estrictas en tiempo real.

## Explicación del código

No se trata de elegir un único servicio para todo, sino de asignar a cada carga de trabajo la primitiva más sencilla y barata que cumpla sus garantías.

## Aplicación práctica

Empieza casi siempre con **D1** (y **R2** si hay archivos). Añade **KV** solo cuando detectes lecturas repetitivas cacheadas, y **Durable Objects** cuando exista coordinación concurrente o tiempo real.

## Errores habituales

- **Usar Durable Objects para hacer un CRUD normal de usuarios o artículos**: pierdes la facilidad de consultas globales SQL entre todos los registros.

## Buenas prácticas

- Documenta en el `README.md` de cada proyecto por qué se eligió cada binding de almacenamiento.

## Ejercicio propuesto

Clasifica estas 5 funcionalidades en KV, D1, R2 o DO: (1) lista de idiomas soportados, (2) pedidos de una tienda, (3) PDF de facturas, (4) cursor en vivo de un documento colaborativo, (5) redirecciones `/promo`.

## Resumen

KV optimiza lectura global eventual, D1 resuelve datos relacionales CRUD y Durable Objects garantiza coordinación fuerte y tiempo real por entidad.

## Documentación oficial

- [Comparativa de almacenamiento en Cloudflare](https://developers.cloudflare.com/workers/platform/storage-objects/)
