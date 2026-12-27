---
title: Buenas prácticas de seguridad para producción
description: Checklist práctico y accionable para auditar tu aplicación de Cloudflare Workers antes de abrirla a tráfico real en producción.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 12
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Revisar sistemáticamente un Worker antes de publicarlo en producción.
- Identificar qué controles automatizar en tu pipeline de CI/CD.

## Explicación técnica

La seguridad en producción no es una tarea única sino una lista de verificación repetible en cada lanzamiento relevante.

## Conceptos fundamentales

| Área | Comprobación obligatoria |
| :-- | :-- |
| **Secretos** | Ninguna API key en código ni en `vars`; `.dev.vars` ignorado en Git |
| **Autenticación** | Contraseñas con PBKDF2 + salt; sesiones solo hash en D1; cookies `HttpOnly; Secure; SameSite` |
| **Autorización** | `requireAuth`/`requireRole` y filtro `user_id` en SQL en todas las rutas privadas |
| **Entradas** | Validación estricta de JSON, tamaños máximos, `magic bytes` en archivos R2 |
| **SQL** | 100 % `.prepare().bind()`; `ORDER BY` con allowlist; sin `SELECT *` sensible |
| **CORS y CSRF** | Lista exacta de orígenes; validación de `Origin` en mutaciones por cookie |
| **Abuso** | Rate limiting en login/formularios y Turnstile en endpoints públicos |
| **Errores y logs** | Sin stack traces en respuestas `500`; sin tokens/PII en `console.log` |
| **Cabeceras** | `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `HSTS` |
| **Backups** | Migraciones versionadas y verificación de Time Travel / exportación D1 |

## Ejemplo de código

Script rápido de auditoría previa al despliegue en `package.json`:

```json title="package.json"
{
	"scripts": {
		"audit:deps": "npm audit --omit=dev",
		"typecheck": "tsc --noEmit",
		"verify": "npm run typecheck && npm run audit:deps && npx wrangler deploy --dry-run"
	}
}
```

## Explicación del código

1. `npm audit --omit=dev`: detecta vulnerabilidades conocidas en dependencias de runtime.
2. `tsc --noEmit` + `wrangler deploy --dry-run`: comprueba tipos y empaquetado sin tocar producción.

## Aplicación práctica

Ejecuta esta checklist completa antes de cada *release* mayor y cuando incorpores un nuevo endpoint público, integración de pago o subida de archivos.

## Errores habituales

- **Dejar endpoints de prueba (`/debug`, `/seed`, `/error-demo`) accesibles en producción**.

## Buenas prácticas

- Mantén `wrangler`, `typescript` y dependencias críticas actualizadas.
- Activa 2FA en GitHub y Cloudflare para todos los miembros del equipo.

## Ejercicio propuesto

Pasa esta checklist punto por punto sobre el Worker de tareas o archivos que has construido durante el curso y corrige al menos dos mejoras concretas.

## Resumen

Una checklist repetible de secretos, auth, validación, SQL seguro, CORS, rate limiting, logs limpios y auditoría de dependencias reduce drásticamente el riesgo de incidentes en producción.

## Documentación oficial

- [Buenas prácticas oficiales de Cloudflare Workers](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/)
- [Modelo de seguridad de Cloudflare](https://developers.cloudflare.com/workers/reference/security-model/)
