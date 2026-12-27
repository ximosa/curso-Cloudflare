---
title: Configurar dominios personalizados y HTTPS
description: Conecta dominios propios y subdominios a tus Workers usando Custom Domains, verifica certificados TLS y desactiva workers.dev en producción si no lo necesitas.
module: Despliegue y producción
moduleNumber: 10
moduleSlug: 10-despliegue-produccion
order: 4
level: Avanzado
duration: 10 min
---

## Objetivos de aprendizaje

- Publicar un Worker bajo tu propio dominio con TLS automático.
- Deshabilitar el subdominio público `workers.dev` en producción cuando corresponda.

## Explicación técnica

El subdominio `*.workers.dev` resulta práctico para pruebas, pero en producción conviene publicar sobre tu propio dominio (`api.midominio.com` o `midominio.com`) y evitar contenido duplicado desactivando `workers_dev`.

## Ejemplo de código

```jsonc title="wrangler.jsonc"
{
	"name": "mi-api",
	"main": "src/index.ts",
	"compatibility_date": "2026-12-25",
	"workers_dev": false,
	"routes": [
		{
			"pattern": "api.midominio.com",
			"custom_domain": true
		}
	]
}
```

## Explicación del código

1. `workers_dev: false`: cierra la URL `*.workers.dev` para que todo el tráfico pase exclusivamente por tu dominio oficial (y tus reglas WAF/DNS).
2. `custom_domain: true`: crea el registro DNS administrado por Cloudflare y emite el certificado SSL/TLS automáticamente.

## Aplicación práctica

Tras conectar el dominio, verifica con `curl -I https://api.midominio.com/api/health` que la respuesta llega sobre `HTTP/2 200` con certificado válido y cabecera HSTS si la configuraste.

## Errores habituales

- **Dejar `workers_dev: true` en producción y permitir que alguien salte reglas WAF aplicadas únicamente a tu dominio personalizado**.

## Buenas prácticas

- Configura DNSSEC y *Always Use HTTPS* en la zona de tu dominio en Cloudflare.

## Ejercicio propuesto

Añade `"workers_dev": false` únicamente bajo `env.production` en tu `wrangler.jsonc`, manteniéndolo accesible en `staging` para pruebas internas.

## Resumen

Usar Custom Domains con `workers_dev: false` en producción centraliza tráfico, TLS, SEO y reglas de seguridad en tu dominio oficial.

## Documentación oficial

- [Custom Domains en Workers](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
