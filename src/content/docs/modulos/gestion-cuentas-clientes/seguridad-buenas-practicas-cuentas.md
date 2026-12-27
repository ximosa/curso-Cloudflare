---
title: Seguridad y buenas prácticas en cuentas de clientes
description: "Checklist de seguridad profesional para cuentas de clientes en Cloudflare: 2FA, mínimo privilegio, protección de API tokens, repositorios y auditoría periódica."
module: Gestión de cuentas Cloudflare para clientes y profesionales
moduleNumber: 11
moduleCode: "07B"
modulePosition: 7.5
moduleSlug: gestion-cuentas-clientes
order: 7
level: Avanzado
duration: 15 min
kind: leccion
---

## Objetivos de aprendizaje

- Aplicar una política estricta de seguridad al operar sobre cuentas Cloudflare de clientes.
- Proteger credenciales, tokens de API y repositorios Git contra fugas accidentales.
- Diferenciar el acceso humano (miembros con 2FA) del acceso automatizado (API tokens acotados para CI/CD).
- Establecer revisiones periódicas de miembros autorizados y un proceso claro de cierre de colaboración.

## Explicación técnica

Gestionar cuentas de terceros conlleva una responsabilidad adicional: un fallo de higiene en el equipo del desarrollador puede impactar directamente en la facturación, la disponibilidad del dominio o los datos privados de una empresa cliente.

La protección real no depende de una sola medida, sino de combinar **identidad individual**, **2FA**, **mínimo privilegio**, **tokens acotados** y **revocación oportuna**.

## Reglas esenciales de seguridad operativa

| Regla | Qué hacer | Qué evitar |
| :-- | :-- | :-- |
| **No compartir contraseñas** | Operar siempre mediante invitaciones nominales en **Members**. | Pedir contraseñas por correo, chat o documentos compartidos. |
| **Autenticación en dos pasos (2FA)** | Exigir 2FA activo tanto en la cuenta del cliente como en la del profesional (preferiblemente app TOTP o llave de seguridad *WebAuthn*). | Depender únicamente de una contraseña reutilizada. |
| **Principio de mínimo privilegio** | Solicitar únicamente el rol y el alcance (*Scope*) necesarios para la tarea. | Usar **Super Administrator** para tareas rutinarias de desarrollo o DNS. |
| **Facturación separada** | Dejar los métodos de pago y facturas bajo control exclusivo del cliente. | Solicitar el rol **Billing** si no gestionas pagos ni contratos. |
| **Tokens API acotados** | Usar *API Tokens* con permisos mínimos, expiración definida y cuenta específica en CI/CD. | Utilizar la *Global API Key* o guardar tokens en el código. |
| **Higiene de repositorios** | Mantener `.dev.vars`, `.env` y claves fuera de Git y cargar secretos en GitHub Actions Secrets / `wrangler secret put`. | Subir credenciales de clientes a repositorios privados o públicos. |
| **Revocación y auditoría** | Retirar permisos al terminar el encargo y revisar miembros cada trimestre. | Dejar antiguos proveedores activos indefinidamente. |

## Gestión segura de API tokens en proyectos de clientes

Cuando automatizas despliegues desde GitHub Actions u otro CI/CD para un cliente:

1. Prefiere tokens creados específicamente para esa tarea (**My Profile → API Tokens** o **Account API Tokens** de la cuenta del cliente cuando el *Super Administrator* lo cree).
2. Limita el token únicamente a la **cuenta del cliente**, a los **permisos exactos** (por ejemplo, *Workers Scripts: Edit* y *D1: Edit*) y fija una **fecha de caducidad**.
3. Guarda el token exclusivamente en los **Secrets** del repositorio o entorno CI/CD del cliente (nunca en el repositorio de la agencia ni en archivos `.jsonc`).
4. Recuerda rotar el token cuando finalice una colaboración técnica o cambie el equipo responsable.

Ejemplo de `.gitignore` mínimo recomendado en cualquier proyecto de Workers para un cliente:

```txt title=".gitignore"
# Secretos y variables locales
.dev.vars
.dev.vars.*
.env
.env.*
!.env.example

# Salidas locales de Wrangler
.wrangler/
dist/
node_modules/
```

:::caution[Diferencia entre `account_id` y secretos]
El `account_id` de `wrangler.jsonc` solo identifica la cuenta de destino, pero **nunca** debes incluir `api_token`, contraseñas de bases externas ni claves de proveedores de correo en `wrangler.jsonc` ni en `vars`. Usa `npx wrangler secret put NOMBRE_SECRETO`.
:::

## Revisión periódica de miembros autorizados

El propietario (*Super Administrator*) debería realizar una auditoría rápida al menos cada trimestre en **Manage Account → Members**:

1. Comprobar si hay **invitaciones pendientes** antiguas y cancelar las que ya no procedan.
2. Verificar la columna de **2FA** y pedir a cualquier miembro sin segundo factor que lo active inmediatamente.
3. Confirmar quién conserva el rol **Super Administrator** (idealmente solo el propietario principal y un respaldo interno de confianza).
4. Revisar cada política de permisos para comprobar si un externo sigue teniendo más acceso del necesario o si ya terminó su proyecto.

## Errores habituales

- **Guardar una *Global API Key* en GitHub Actions:** una *Global API Key* hereda todos los privilegios de la cuenta y no puede acotarse a un solo Worker ni a una fecha de caducidad.
- **Usar la misma cuenta compartida para toda una agencia (`dev@agencia.com` con contraseña compartida):** impide revocar a un empleado concreto y rompe la auditoría de cambios.
- **No revocar los *API Tokens* al retirar a un miembro:** aunque un desarrollador salga de la cuenta, un *Account API Token* copiado previamente en otro CI/CD seguirá activo hasta que el cliente lo revoque explícitamente.

## Buenas prácticas

- Mantén un segundo *Super Administrator* interno de confianza dentro de la propia empresa cliente para evitar bloqueos si el responsable principal pierde acceso a su correo.
- Documenta qué tokens automáticos existen para cada repositorio del cliente y cuándo caducan.
- Cuando trabajes con secretos de aplicación en Workers, deja que el cliente o el responsable autorizado los introduzca o rótalos tras la entrega final.

## Ejercicio propuesto

Audita uno de tus proyectos reales o de práctica (sin usar credenciales reales) y redacta un breve informe de 6 puntos verificando: 2FA activo, rol mínimo del miembro, exclusión de `.dev.vars` en `.gitignore`, uso de API Token acotado en lugar de Global API Key, separación de facturación y fecha prevista de revisión de acceso.

## Resumen

La seguridad profesional en cuentas de clientes se apoya en disciplina constante: **ninguna contraseña compartida**, **2FA obligatorio**, **mínimo privilegio** (sin *Super Administrator* ni *Billing* para desarrollo rutinario), **API tokens acotados**, **repositorios limpios** y **revisiones trimestrales** en **Members**.

## Documentación oficial

- [Cloudflare Fundamentals · Manage members](https://developers.cloudflare.com/fundamentals/manage-members/manage/)
- [Roles and permissions](https://developers.cloudflare.com/fundamentals/manage-members/roles/)
- [Create API tokens](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)
