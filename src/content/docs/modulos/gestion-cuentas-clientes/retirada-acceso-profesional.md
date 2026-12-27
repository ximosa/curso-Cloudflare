---
title: Retirada del acceso profesional
description: "Cómo revocar permisos o eliminar completamente a un colaborador desde Members, y cómo un desarrollador puede abandonar una cuenta a la que fue invitado."
module: Gestión de cuentas Cloudflare para clientes y profesionales
moduleNumber: 11
moduleCode: "07B"
modulePosition: 7.5
moduleSlug: gestion-cuentas-clientes
order: 8
level: Inicial
duration: 13 min
kind: leccion
---

## Objetivos de aprendizaje

- Modificar, acotar o revocar por completo el acceso de un desarrollador o agencia desde la cuenta del cliente.
- Verificar que la retirada del acceso se ha hecho efectiva y que no quedan tokens automáticos activos.
- Conocer el procedimiento para que un profesional abandone voluntariamente una cuenta cuando termina un encargo.
- Resolver los casos donde el botón de abandonar no está disponible para un colaborador.

## Explicación técnica

Toda colaboración técnica tiene un ciclo de vida: alta, trabajo activo, entrega y **cierre**. Igual de importante que invitar correctamente al principio es **cerrar el acceso con limpieza** al terminar un proyecto o un contrato de mantenimiento.

En Cloudflare, los permisos son revocables en cualquier momento por un **Super Administrator** sin necesidad de cambiar la contraseña del propietario ni recrear los Workers o dominios.

## Parte A · Cómo el propietario revoca el acceso

1. Inicia sesión en [dash.cloudflare.com](https://dash.cloudflare.com/) con una cuenta **Super Administrator**.
2. Selecciona la cuenta correspondiente y abre **Manage Account → Members**.
3. Localiza al colaborador o miembro de la agencia en la lista.
4. Despliega su fila (o entra en las opciones de gestión del miembro) para **revisar sus políticas de permisos** actuales.
5. Según la situación, elige una de las dos opciones:
   - **Reducir o modificar permisos:** si el proyecto pasa a una fase de soporte puntual, edita o elimina las políticas de escritura (por ejemplo, cambia *Workers Platform Admin* por *Workers Platform (Read-only)* o elimina acceso a un dominio concreto).
   - **Revocar completamente su acceso:** selecciona **Remove** (eliminar miembro) y confirma la acción. La persona pierde el acceso a la cuenta de forma inmediata.
6. **Comprueba que ya no aparece en la lista de miembros activos** ni en las invitaciones pendientes.

### Lista de cierre obligatorio tras revocar al miembro

Revocar la membresía bloquea el acceso al panel web del colaborador, pero antes de dar por cerrado el proceso conviene revisar también:

| Comprobación | Por qué es necesaria |
| :-- | :-- |
| **Account API Tokens** creados para el proyecto | Los tokens de cuenta no desaparecen automáticamente al eliminar a una persona si no estaban ligados a su usuario; revoca o rota los que no se vayan a reutilizar. |
| **User API Tokens** usados en CI/CD | Si un pipeline de GitHub Actions usaba un token personal del desarrollador, fallará tras la salida: sustitúyelo antes por un token controlado por el cliente. |
| **Secretos de aplicación** compartidos | Si el colaborador conoció claves externas (proveedor de correo, webhook, pasarela de pago), rótalas con `npx wrangler secret put`. |
| **Respaldo de *Super Administrator*** | Confirma que la empresa cliente mantiene acceso verificado y 2FA activo tras la salida del externo. |

:::note[Si el profesional tenía acceso a un Worker concreto]
Las asignaciones realizadas desde el botón **Invite** de un Worker individual también se gestionan y revocan desde **Manage Account → Members** revisando sus políticas asociadas.
:::

## Parte B · Cómo un profesional puede abandonar una cuenta

Cuando eres tú el desarrollador o agencia y termina el proyecto, no necesitas esperar indefinidamente a que el cliente limpie su panel. Puedes solicitar el cierre o abandonar la cuenta por tu cuenta:

1. Inicia sesión en [dash.cloudflare.com](https://dash.cloudflare.com/).
2. En el selector superior o lateral, **selecciona la cuenta del cliente** que quieres abandonar.
3. Ve a **Manage Account → Members**.
4. Localiza **tu propia fila** (tu correo electrónico).
5. Abre las opciones de tu registro y selecciona **Leave** para abandonar la cuenta y confirmar.

:::caution[Cuando no puedes abandonar la cuenta tú mismo]
Si eres el único *Super Administrator* de la cuenta, o tu rol actual restringe la auto-eliminación en el panel, Cloudflare no te permitirá completarlo por tu cuenta. En ese caso, solicita por escrito al **Super Administrator** del cliente que te retire desde **Manage Account → Members** (o que asigne antes otro *Super Administrator* interno si fuese el único).
:::

## Comprobación final de la retirada

Tras retirar el acceso o abandonar la cuenta:

- **Desde el lado del propietario:** confirma que el usuario ya no figura en **Members** ni en invitaciones pendientes, y que el Worker / dominio sigue respondiendo correctamente (`curl -I https://api.empresa-cliente.example/health`).
- **Desde el lado del profesional:** recarga el panel y ejecuta `npx wrangler whoami`; la cuenta del cliente ya no debe aparecer en tu listado de cuentas accesibles.

## Errores habituales

- **Creer que eliminar al miembro detiene el Worker en producción:** los Workers, bases D1, buckets R2 y dominios **pertenecen a la cuenta del cliente** y continúan funcionando sin interrupción.
- **No sustituir tokens de CI/CD antes de revocar:** si GitHub Actions dependía del token personal del desarrollador, el siguiente despliegue automático fallará.
- **Dejar un acceso «por si acaso» sin fecha ni motivo:** acumular accesos obsoletos aumenta el riesgo de cambios accidentales en cuentas que ya no mantienes.

## Buenas prácticas

- Integra la retirada de permisos como el **último paso formal** de tu lista de entrega del proyecto (*handover*).
- Entrega un documento breve con: recursos creados, ubicación del repositorio, migraciones D1 y qué tokens conviene rotar tras tu salida.
- Si el cliente te pide un mantenimiento futuro meses después, bastará con enviar una nueva invitación limpia durante el tiempo necesario.

## Ejercicio propuesto

Redacta un pequeño checklist de *offboarding* (salida ordenada) de 8 puntos dividido en dos bloques: **acciones del cliente (*Super Administrator*)** y **acciones del profesional antes de abandonar la cuenta**. Asegúrate de incluir la verificación en `Members`, la rotación de tokens y la comprobación de `npx wrangler whoami`.

## Resumen

Retirar el acceso en Cloudflare es rápido y seguro: el propietario entra en **Manage Account → Members**, revisa o elimina las políticas del colaborador y comprueba la rotación de tokens y secretos. Por su parte, el profesional puede abandonar cuentas ya finalizadas con **Leave** (o solicitar la baja al *Super Administrator* si su rol lo impide).

## Documentación oficial

- [Manage account members](https://developers.cloudflare.com/fundamentals/manage-members/manage/)
- [Cloudflare Fundamentals · Members and policies](https://developers.cloudflare.com/fundamentals/manage-members/)
- [Roles and permissions](https://developers.cloudflare.com/fundamentals/manage-members/roles/)
