---
title: Crear una cuenta de Cloudflare y preparar el entorno
description: Configura tu cuenta de Cloudflare, el subdominio workers.dev, la autenticación en doble factor y los permisos necesarios para desplegar Workers.
module: Configuración del entorno
moduleNumber: 2
moduleSlug: 02-configuracion-entorno
order: 1
level: Inicial
duration: 10 min
---

## Objetivos de aprendizaje

- Crear una cuenta de Cloudflare y activar el subdominio gratuito `workers.dev`.
- Asegurar la cuenta con autenticación en dos pasos (2FA) y entender el papel del Account ID.
- Dejar listo el entorno de trabajo antes de instalar Wrangler.

## Explicación técnica

Para desplegar Workers, bases de datos D1, namespaces KV o buckets R2 necesitas una cuenta gratuita de Cloudflare. No es obligatorio comprar ni transferir un dominio propio: Cloudflare asigna un subdominio gratuito `*.workers.dev` para pruebas y proyectos personales.

## Conceptos fundamentales

- **Account ID**: identificador único de tu cuenta necesario en integraciones de CI/CD y algunos comandos avanzados.
- **Subdominio `workers.dev`**: dominio de desarrollo bajo el que se publican tus Workers (`nombre-worker.tu-subdominio.workers.dev`).
- **API Tokens**: credenciales con permisos granulares (más seguras que la *Global API Key*) que se usan en GitHub Actions y scripts automatizados.

## Ejemplo de configuración

Una vez creada la cuenta, verifica que puedes autenticarte desde tu terminal (tras instalar Wrangler en las próximas lecciones):

```bash
# Inicia sesión abriendo el navegador con OAuth
npx wrangler login

# Comprueba qué cuenta está activa y tus permisos
npx wrangler whoami
```

Salida esperada aproximada:

```text
Getting User settings...
👋 You are logged in with an OAuth Token, associated with the email tu-correo@dominio.com!
┌───────────────────┬──────────────────────────────────┐
│ Account Name      │ Account ID                       │
├───────────────────┼──────────────────────────────────┤
│ Mi Cuenta         │ 1234567890abcdef1234567890abcdef │
└───────────────────┴──────────────────────────────────┘
```

## Explicación del código

1. `wrangler login`: utiliza OAuth en el navegador para evitar pegar claves API manualmente en tu ordenador local.
2. `wrangler whoami`: confirma qué usuario y qué cuenta están vinculados a la sesión local antes de ejecutar despliegues.

## Aplicación práctica

Completa estos pasos en el panel de Cloudflare (`dash.cloudflare.com`):
1. Registra tu cuenta y verifica el correo electrónico.
2. Activa 2FA en **My Profile → Authentication**.
3. Accede a **Workers & Pages** para inicializar tu subdominio `*.workers.dev`.
4. Si trabajas en equipo o con CI/CD, crea más adelante un **API Token** limitado a los recursos estrictamente necesarios.

## Errores habituales

- **Usar la Global API Key en CI/CD**: si se filtra, compromete toda la cuenta. Usa siempre **API Tokens** con permisos mínimos.
- **No activar el subdominio `workers.dev` antes del primer despliegue**: el primer `wrangler deploy` puede fallar si no hay subdominio ni ruta personalizada.

## Buenas prácticas

- Mantén el desarrollo diario autenticado con `wrangler login`.
- Separa cuentas o entornos (`staging` y `production`) en proyectos de empresa.
- Guarda tus tokens solo en gestores de secretos (como GitHub Secrets), nunca en el repositorio.

## Ejercicio propuesto

Crea tu cuenta de Cloudflare, habilita la autenticación en dos pasos, elige un subdominio `workers.dev` descriptivo y anota dónde consultar tu **Account ID** desde el panel (sin compartirlo públicamente).

## Resumen

Una cuenta segura con 2FA, un subdominio `workers.dev` activo y autenticación OAuth local te preparan para crear y desplegar Workers sin fricciones ni riesgo de exponer credenciales.

## Documentación oficial

- [Primeros pasos en Cloudflare Workers](https://developers.cloudflare.com/workers/get-started/guide/)
- [Autenticación de Wrangler y API Tokens](https://developers.cloudflare.com/workers/wrangler/system-environment-variables/)
