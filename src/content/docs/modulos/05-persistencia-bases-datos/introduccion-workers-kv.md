---
title: Introducción a Workers KV
description: Comprende cómo funciona Workers KV, su replicación global orientada a lecturas rápidas, TTL y consistencia eventual.
module: Persistencia y bases de datos
moduleNumber: 5
moduleSlug: 05-persistencia-bases-datos
order: 2
level: Intermedio
duration: 11 min
---

## Objetivos de aprendizaje

- Entender la arquitectura de Workers KV (lecturas ultrarrápidas en edge y consistencia eventual).
- Crear un namespace KV y vincularlo en `wrangler.jsonc`.
- Saber qué significan `expirationTtl` y `cacheTtl`.

## Explicación técnica

**Workers KV** es un almacén clave-valor global optimizado para aplicaciones con **muchas lecturas y pocas escrituras**. Los datos se escriben en un almacenamiento centralizado y se cachean en el edge conforme se solicitan desde distintas regiones.

Por esa arquitectura, los cambios pueden tardar hasta ~60 segundos en propagarse globalmente (**consistencia eventual**).

## Conceptos fundamentales

- **Namespace**: contenedor lógico de pares clave-valor (equivalente a una "tabla" sin esquema).
- **TTL (`expirationTtl`)**: borrado automático de la clave tras un número de segundos (mínimo 60 segundos).
- **Metadatos pequeños**: cada clave puede guardar un pequeño objeto JSON de metadatos junto al valor para consultarlo en listados sin leer el valor entero.

## Ejemplo de código

Crea el namespace desde terminal:

```bash
npx wrangler kv namespace create APP_CONFIG
```

Añade el ID devuelto a `wrangler.jsonc`:

```jsonc title="wrangler.jsonc"
{
	"kv_namespaces": [
		{
			"binding": "APP_CONFIG",
			"id": "0123456789abcdef0123456789abcdef"
		}
	]
}
```

## Explicación del código

1. `wrangler kv namespace create APP_CONFIG`: crea el namespace en tu cuenta y muestra el bloque JSONC listo para copiar.
2. En local (`wrangler dev`), Wrangler simula automáticamente `env.APP_CONFIG` dentro de `.wrangler/state` sin afectar producción.

## Aplicación práctica

Casos ideales de Workers KV:
- *Feature flags* y configuración de la aplicación.
- Mapas de redirecciones dinámicas (`slug → URL destino`).
- Caché de resultados costosos o respuestas de APIs externas.
- Traducciones o catálogos públicos casi estáticos.

## Errores habituales

- **Escribir y leer inmediatamente desde otra región esperando consistencia fuerte**: puede devolverse el valor anterior durante unos segundos.
- **Sobrescribir la misma clave múltiples veces por segundo**: KV tiene un límite de ~1 escritura por segundo sobre la misma clave.

## Buenas prácticas

- Prefija tus claves con un espacio de nombres lógico (`flag:dark-mode`, `redirect:/promo`).
- Regenera tipos con `npx wrangler types` tras añadir el namespace.

## Ejercicio propuesto

Crea un namespace KV de prueba llamado `APP_CONFIG`, decláralo en `wrangler.jsonc` y ejecuta `npx wrangler types` para comprobar que `APP_CONFIG: KVNamespace` aparece en `worker-configuration.d.ts`.

## Resumen

Workers KV es un almacén clave-valor global ideal para configuración, redirecciones y cachés de alta lectura, siempre teniendo en cuenta su consistencia eventual.

## Documentación oficial

- [Documentación oficial de Workers KV](https://developers.cloudflare.com/kv/)
- [Cómo funciona KV](https://developers.cloudflare.com/kv/concepts/how-kv-works/)
