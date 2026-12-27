---
title: Configuración de dominios y rutas en Astro + Workers
description: Conecta dominios personalizados, subdominios API y rutas específicas en wrangler.jsonc para servir frontend Astro y Workers con HTTPS automático.
module: Integración con Astro
moduleNumber: 8
moduleSlug: 08-integracion-astro
order: 11
level: Avanzado
duration: 10 min
---

## Objetivos de aprendizaje

- Configurar *Custom Domains* y *Routes* en `wrangler.jsonc`.
- Enrutar un dominio raíz (`midominio.com`) y un subdominio (`api.midominio.com`) de manera limpia.

## Explicación técnica

Cloudflare ofrece dos formas de conectar tu dominio a un Worker:
- **Custom Domains (`custom_domain: true`)**: recomendado cuando el Worker **es** el origen completo del dominio o subdominio (`app.midominio.com`, `api.midominio.com`). Gestiona DNS y certificado TLS automáticamente.
- **Routes**: recomendado cuando el Worker intercepta solo un prefijo concreto (por ejemplo `midominio.com/api/*`) delante de otro origen existente.

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"name": "mi-app-astro",
	"compatibility_date": "2026-12-25",
	"main": "@astrojs/cloudflare/entrypoints/server",
	"assets": { "directory": "./dist" },
	"routes": [
		{
			"pattern": "midominio.com",
			"custom_domain": true
		},
		{
			"pattern": "www.midominio.com",
			"custom_domain": true
		}
	]
}
```

## Explicación del código

1. Al usar `custom_domain: true`, no necesitas crear registros DNS `A` o `CNAME` dummy manualmente: Wrangler y Cloudflare se encargan de crear el registro y emitir TLS.
2. Si también deseas redirigir `www.` hacia el dominio raíz (o viceversa) para SEO, puedes hacerlo con una **Redirect Rule** de Cloudflare o desde el propio middleware.

## Aplicación práctica

Define siempre la URL canónica (`site: 'https://midominio.com'`) en `astro.config.mjs` para que `<link rel="canonical">`, `og:url` y `sitemap.xml` utilicen el dominio definitivo de producción.

## Errores habituales

- **Tener un registro DNS `A` previo en conflicto al crear un Custom Domain**.
- **Servir el mismo contenido bajo `www.` y dominio raíz sin redirección ni canonical**: duplica páginas en Google.

## Buenas prácticas

- Mantén el dominio de producción declarado bajo `env.production.routes` en `wrangler.jsonc`.

## Ejercicio propuesto

Añade `site` en `astro.config.mjs` y prepara la configuración `env.production.routes` para `tudominio.com` con `custom_domain: true`.

## Resumen

Los Custom Domains en `wrangler.jsonc` conectan tu aplicación Astro + Workers a tu dominio con DNS y HTTPS automáticos sin proxy ni certificados manuales.

## Documentación oficial

- [Custom Domains y Routes en Workers](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
