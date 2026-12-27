---
title: Acceso individual a Cloudflare Workers
description: "Cómo invitar colaboradores directamente desde un Worker concreto y diferencias entre Metadata Read-Only, Content Read-Only, Editor y Admin."
module: Gestión de cuentas Cloudflare para clientes y profesionales
moduleNumber: 11
moduleCode: "07B"
modulePosition: 7.5
moduleSlug: gestion-cuentas-clientes
order: 5
level: Intermedio
duration: 14 min
kind: leccion
---

## Objetivos de aprendizaje

- Invitar a un colaborador directamente desde el panel de un Worker individual sin conceder acceso global a la cuenta.
- Diferenciar con exactitud los cuatro niveles de acceso disponibles: *Metadata Read-Only*, *Content Read-Only*, *Editor* y *Admin*.
- Saber qué ocurre cuando la persona invitada todavía no pertenece a la cuenta de Cloudflare del cliente.
- Decidir cuándo conviene un permiso a nivel de Worker frente a un rol de plataforma completo.

## Explicación técnica

Desde la actualización anunciada por Cloudflare en septiembre de 2026, es posible **invitar colaboradores y conceder permisos acotados a un Worker específico directamente desde la vista general del propio Worker**, sin necesidad de abrir **Manage Account → Members** manualmente.

Esta capacidad es especialmente útil en cuentas de clientes que ejecutan varios Workers (por ejemplo, una API de facturación, un Worker de autenticación y un microservicio de correo) y desean limitar la colaboración externa **exclusivamente al Worker asignado**.

:::note[Requisito para invitar desde un Worker]
Solo los miembros con el rol **Super Administrator** pueden invitar usuarios directamente desde el panel de un Worker.
:::

## Los cuatro niveles de acceso por Worker

| Nivel de acceso | Qué permite hacer | Qué NO permite | Cuándo conviene usarlo |
| :-- | :-- | :-- | :-- |
| **Metadata Read-Only** | Ver configuración, métricas, logs y trazas de observabilidad del Worker. | **No** permite leer el código fuente ni secretos, ni modificar o desplegar cambios. | Soporte técnico, monitorización de rendimiento, SRE o revisión de errores sin exponer la propiedad intelectual del código. |
| **Content Read-Only** | Todo lo de *Metadata Read-Only*, más leer el código fuente y contenido del Worker. | **No** permite modificar ajustes, desplegar nuevas versiones ni eliminar el Worker. | Auditorías de código, consultoría de seguridad, *code reviews* externos o transferencia de conocimiento. |
| **Editor** | Todo lo de *Content Read-Only*, más actualizar la configuración y desplegar cambios en ese Worker. | **No** permite crear Workers nuevos ni eliminar el Worker existente. | Desarrollador o agencia encargada de mantener y actualizar un Worker ya desplegado por el cliente. |
| **Admin** | Control completo sobre ese Worker concreto, incluida la capacidad de **eliminarlo**. | Limitado al recurso asignado (no concede *Super Administrator* sobre toda la cuenta). | Responsable técnico principal de un servicio crítico que también necesita gestionar su ciclo de vida completo. |

## Procedimiento paso a paso

### Invitar desde el panel del Worker

1. El propietario (*Super Administrator*) inicia sesión en [dash.cloudflare.com](https://dash.cloudflare.com/) y selecciona la cuenta correcta.
2. Accede a **Workers & Pages** y abre el Worker concreto (por ejemplo, `api-pedidos`).
3. En la página de resumen (**Overview**) del Worker, pulsa el botón **Invite**.
4. Introduce el correo electrónico del colaborador o compañero.
5. Selecciona el nivel de acceso adecuado (**Metadata Read-Only**, **Content Read-Only**, **Editor** o **Admin**).
6. Confirma el envío.

### ¿Qué pasa si el usuario todavía no es miembro de la cuenta?

El flujo contempla automáticamente ambos escenarios:

- **Si ya es miembro de la cuenta:** Cloudflare aplica el acceso al Worker concreto de forma **inmediata**.
- **Si todavía no pertenece a la cuenta:** Cloudflare **envía automáticamente un correo de invitación** para incorporarse a la cuenta del cliente. En cuanto el profesional acepta la invitación, recibe únicamente el acceso asignado a ese Worker.

### Asignar el mismo alcance desde *Members*

También es posible configurar o revisar estas mismas políticas desde **Manage Account → Members**, eligiendo una **Permission Policy** con alcance **Individual Workers** y seleccionando uno o varios Workers concretos. Esto facilita auditar todos los permisos desde un único lugar.

## Cuándo usar acceso individual vs *Workers Platform Admin*

- **Usa acceso individual a un Worker** cuando el Worker ya existe y el colaborador solo necesita observar logs, revisar código o desplegar actualizaciones sobre ese servicio concreto.
- **Usa *Workers Platform Admin*** (o permisos por producto adicionales) cuando el profesional debe crear varios Workers nuevos, administrar bases de datos D1, namespaces KV, buckets R2 o configurar integraciones completas en la cuenta.

## Errores habituales

- **Conceder *Admin* a un desarrollador que solo necesita desplegar actualizaciones:** con *Editor* evita el riesgo de borrar el Worker por accidente.
- **Esperar que *Metadata Read-Only* permita ver el script en el editor:** ese nivel oculta intencionadamente el código fuente para protegerlo.
- **Intentar invitar desde una cuenta que no es *Super Administrator*:** si no ves la opción o está bloqueada, solicita al propietario que realice la invitación.
- **Olvidar revisar si el Worker depende de D1, KV o R2:** si el desarrollador necesita inspeccionar datos o ejecutar migraciones, necesitará también el permiso correspondiente sobre esos recursos.

## Buenas prácticas

- Empieza siempre por el nivel más bajo que permita desbloquear la tarea (*Metadata Read-Only* o *Content Read-Only*) y sube a *Editor* solo cuando haya que desplegar cambios.
- Acompaña la invitación con el nombre exacto del Worker y una breve nota sobre los entornos (*staging* / *producción*).
- Revisa trimestralmente las políticas de **Individual Workers** en **Manage Account → Members** para retirar colaboradores que ya no trabajen en ese servicio.

## Ejercicio propuesto

Una empresa tiene dos Workers en producción (`checkout-api` y `newsletter-worker`) y un Worker de pruebas (`checkout-staging`). Debes asignar acceso a:
- Un consultor de rendimiento que investigará latencia en `checkout-api`.
- Una agencia externa que mantendrá el código de `newsletter-worker`.
- Un desarrollador externo que hará una auditoría de seguridad sobre `checkout-staging` sin desplegar cambios.

Indica el nivel de acceso exacto (*Metadata Read-Only*, *Content Read-Only*, *Editor* o *Admin*) para cada caso y qué ocurriría si la agencia todavía no formara parte de la cuenta del cliente.

## Resumen

Invitar directamente desde el panel de un Worker simplifica el principio de mínimo privilegio: permite elegir entre **Metadata Read-Only**, **Content Read-Only**, **Editor** y **Admin** para un único recurso, e incorpora automáticamente por correo a colaboradores que aún no pertenecían a la cuenta.

## Documentación oficial

- [Changelog oficial · Invite members directly to specific Workers (21 sep 2026)](https://developers.cloudflare.com/changelog/post/2026-09-21-invite-members-to-workers/)
- [Roles and permissions](https://developers.cloudflare.com/fundamentals/manage-members/roles/)
- [Manage account members](https://developers.cloudflare.com/fundamentals/manage-members/manage/)
