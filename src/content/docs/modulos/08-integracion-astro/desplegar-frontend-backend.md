---
title: Desplegar frontend y backend juntos o separados
description: Ejecuta el build y despliegue de Astro en Cloudflare Workers con Wrangler y compara los flujos de despliegue unificado y multi-servicio.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 10
level: Avanzado
duration: 11 min
---

## Objetivos de aprendizaje

- Compilar y desplegar una aplicación Astro + Workers con un único flujo de comandos.
- Saber cuándo conviene mantener el backend dentro de Astro y cuándo desplegar dos Workers separados.

## Explicación técnica

El despliegue unificado de Astro en Cloudflare Workers sigue una secuencia directa: **verificar tipos → compilar Astro (`dist/`) → aplicar migraciones pendientes → desplegar con Wrangler**.

## Ejemplo de código

Scripts recomendados en `package.json`:

```json title="package.json"
{
	"scripts": {
		"dev": "astro dev",
		"build": "astro build",
		"preview": "astro build && wrangler dev",
		"check": "astro check && tsc --noEmit",
		"deploy": "astro build && wrangler deploy",
		"deploy:prod": "astro build && wrangler d1 migrations apply astro-notes-db --remote && wrangler deploy"
	}
}
```

## Explicación del código

1. `preview`: `astro build && wrangler dev` prueba la aplicación compilada real sobre el runtime `workerd` antes de subirla a Internet.
2. `deploy:prod`: aplica primero migraciones remotas compatibles hacia atrás y después despliega el nuevo Worker + assets estáticos.

## Aplicación práctica

Si separas frontend y backend en dos proyectos (por ejemplo `web/` en Astro y `api/` en Workers):
- Puedes conectar ambos mediante **Service Bindings** (llamadas internas Worker-a-Worker con latencia mínima y sin pasar por Internet público) o mediante dominios (`www.dominio.com` y `api.dominio.com`).

## Errores habituales

- **Desplegar sin ejecutar `astro build` primero**: Wrangler subiría una carpeta `dist/` desactualizada o vacía.

## Buenas prácticas

- Prueba siempre con `npm run preview` (`astro build && wrangler dev`) cambios en `astro.config.mjs`, middleware o bindings antes de desplegar.

## Ejercicio propuesto

Configura los scripts `preview`, `check` y `deploy` en tu `package.json` de Astro y verifica localmente que `npm run preview` sirve correctamente tanto páginas estáticas como endpoints `/api/*`.

## Resumen

Desplegar Astro y Workers juntos simplifica dominio, cookies y CI/CD en un solo comando (`astro build && wrangler deploy`); si necesitas separar servicios, los Service Bindings conectan ambos sin sobrecoste de red pública.

## Documentación oficial

- [Service Bindings en Cloudflare Workers](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)
- [Despliegue de Astro en Cloudflare](https://docs.astro.build/en/guides/integrations-guide/cloudflare/)
