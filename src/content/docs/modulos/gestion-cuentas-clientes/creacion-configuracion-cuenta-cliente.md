---
title: Creación y configuración de la cuenta del cliente
description: "Guía paso a paso para que el cliente cree su cuenta Cloudflare, añada y conecte su dominio por DNS y deje listo el entorno antes de invitar al desarrollador."
module: Gestión de cuentas Cloudflare para clientes y profesionales
moduleNumber: 11
moduleCode: "07B"
modulePosition: 7.5
moduleSlug: gestion-cuentas-clientes
order: 2
level: Inicial
duration: 15 min
kind: leccion
---

## Objetivos de aprendizaje

- Guiar a un cliente paso a paso en la creación segura de su cuenta de Cloudflare.
- Añadir un dominio, revisar sus registros DNS y configurar los *nameservers* correctamente.
- Verificar la activación de la zona, el certificado TLS/SSL y la resolución DNS.
- Preparar la lista de comprobación que el cliente debe completar antes de invitar al equipo técnico.

## Explicación técnica

Antes de que el desarrollador pueda configurar rutas en un dominio, conectar Workers a subdominios personalizados o desplegar servicios de producción, la cuenta del cliente debe estar creada, verificada y con la zona DNS activa en Cloudflare.

Acompañar al cliente en esta fase inicial (por videollamada o con instrucciones escritas claras) evita errores como perder registros de correo electrónico (`MX`, `SPF`, `DKIM`) o activar el proxy naranja sobre registros que no corresponden.

## Procedimiento paso a paso

### 1. Crear la cuenta de Cloudflare del cliente

1. El cliente accede a [dash.cloudflare.com](https://dash.cloudflare.com/) y se registra utilizando un **correo corporativo bajo control de la empresa** (mejor un alias de administración que el correo personal de un empleado que pueda marcharse).
2. Confirma la dirección desde el correo de verificación enviado por Cloudflare. Este paso es **imprescindible** para poder invitar miembros o gestionar permisos más adelante.
3. Activa inmediatamente la **autenticación en dos pasos (2FA)** en **My Profile → Authentication**.
4. Si prevé contratar planes de pago o superar la cuota gratuita de Workers, D1 o R2, el cliente introduce su método de pago desde **Manage Account → Billing**.

### 2. Añadir el dominio (zona) a la cuenta

1. En el panel principal, el cliente selecciona **Add a domain** (o **Onboard a domain**).
2. Introduce el dominio raíz (por ejemplo, `empresa-cliente.example`) sin `https://` ni `www`.
3. Elige el plan correspondiente (el plan **Free** es suficiente para añadir el dominio y comenzar con Workers; el cliente puede escalar más adelante si lo necesita).
4. Cloudflare realiza un escaneo automático de los registros DNS actuales (`A`, `AAAA`, `CNAME`, `MX`, `TXT`).

:::caution[Revisión obligatoria de registros de correo]
Antes de continuar, pide al cliente que contraste los registros `MX`, `TXT` (SPF, DKIM, DMARC) y subdominios críticos con la configuración de su proveedor actual. Un registro `MX` ausente o proxied por error puede interrumpir el correo corporativo.
:::

### 3. Configurar los servidores DNS (*nameservers*)

1. Cloudflare muestra dos servidores de nombres asignados a la zona (por ejemplo, `anna.ns.cloudflare.com` y `ben.ns.cloudflare.com`).
2. El cliente accede a su **registrador de dominios** (donde compró el dominio) y sustituye los *nameservers* anteriores por los dos indicados por Cloudflare.
3. Guarda los cambios y regresa al panel de Cloudflare para pulsar **Check nameservers now** (la propagación suele completarse entre minutos y 24 horas según el registrador y el TTL previo).

### 4. Comprobar que el dominio está correctamente conectado

El cliente y el desarrollador pueden confirmar la activación desde dos frentes:

- En el panel de Cloudflare, la zona pasa de **Pending Nameserver Update** a **Active**.
- Desde la terminal local, comprobando los registros `NS` y la respuesta HTTP:

```bash
# Comprobar que los nameservers ya apuntan a Cloudflare
dig NS empresa-cliente.example +short

# Comprobar que la web responde con cabeceras TLS válidas
curl -I https://empresa-cliente.example
```

### 5. Verificar el funcionamiento de los servicios existentes

Una vez activa la zona, conviene comprobar en unos minutos:

- La web principal carga con HTTPS válido y sin bucles de redirección (revisar que el modo SSL/TLS en Cloudflare esté en **Full (strict)** si el servidor de origen tiene certificado válido).
- El envío y recepción de correo corporativo siguen funcionando con normalidad.
- Los subdominios importantes (`www`, `app`, `api`, `mail`) resuelven como se esperaba.

## Qué debe configurar el cliente antes de invitar al desarrollador

Usa esta lista de verificación previa antes de emitir la invitación técnica:

| Comprobación | Responsable | Motivo |
| :-- | :-- | :-- |
| Correo principal de la cuenta verificado | Cliente | Requisito obligatorio para gestionar miembros |
| Autenticación 2FA activada | Cliente | Protege el control global (*Super Administrator*) |
| Dominio en estado **Active** | Cliente | Necesario para asignar rutas y dominios a Workers |
| Registros `MX`/`TXT` de correo revisados | Cliente | Evita interrupciones en el correo de la empresa |
| Método de pago añadido (solo si aplica) | Cliente | Permite usar planes de pago sin pedir acceso a facturación al desarrollador |
| Correo profesional del desarrollador confirmado | Ambos | Garantiza invitar a la cuenta correcta |

## Errores habituales

- **No verificar el correo de la cuenta:** Cloudflare bloquea acciones administrativas como enviar invitaciones si la cuenta principal no tiene el correo confirmado.
- **Usar modo SSL *Flexible* con un origen que ya redirige a HTTPS:** provoca el error `ERR_TOO_MANY_REDIRECTS` inmediatamente al activar la zona.
- **Delegar los *nameservers* sin desactivar DNSSEC en el registrador antiguo:** puede dejar el dominio temporalmente inaccesible hasta actualizar o deshabilitar el registro DS.

## Buenas prácticas

- Pide al cliente que conserve una copia de los registros DNS exportados (**DNS → Records → Export**) antes de hacer cambios importantes.
- Documenta en qué proveedor está registrado el dominio y dónde se aloja el correo, separado de la gestión de Workers.
- Si el cliente aún no tiene dominio listo, puede invitar al desarrollador igualmente para desplegar inicialmente el Worker en `*.workers.dev` y conectar el dominio después.

## Ejercicio propuesto

Prepara una guía de bienvenida en Markdown de una página para un cliente no técnico. Debe incluir únicamente los 4 pasos que tiene que completar (crear cuenta + verificar correo, activar 2FA, añadir el dominio revisando el correo corporativo y confirmar los *nameservers*), más la lista de comprobación final previa a invitarte.

## Resumen

Una buena incorporación comienza antes de escribir código: el cliente crea la cuenta con correo corporativo verificado, activa 2FA, conecta su dominio manteniendo intactos los registros de correo y verifica el estado **Active**. Con esa base lista, la invitación al desarrollador es limpia y segura.

## Documentación oficial

- [Cloudflare Fundamentals · Manage members](https://developers.cloudflare.com/fundamentals/manage-members/manage/)
- [Cloudflare DNS · Onboard a domain](https://developers.cloudflare.com/fundamentals/manage-domains/add-site/)
- [SSL/TLS encryption modes](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/)
