---
title: Control de acceso (RBAC y propiedad de recursos)
description: Implementa control de acceso basado en roles (RBAC) y validación de propiedad de registros para prevenir vulnerabilidades IDOR en Cloudflare D1.
module: Seguridad y autenticación
moduleNumber: 7
moduleSlug: 07-seguridad-autenticacion
order: 10
level: Avanzado
duration: 12 min
---

## Objetivos de aprendizaje

- Combinar permisos por rol (`admin`, `editor`, `viewer`) con comprobación de propietario (`owner_id`).
- Prevenir vulnerabilidades **IDOR** (*Insecure Direct Object Reference*).

## Explicación técnica

Una de las fallas más habituales en APIs REST es autenticar al usuario (`requireAuth`) pero olvidar verificar si **ese recurso concreto le pertenece**. Por ejemplo, `GET /api/notes/842` devuelve la nota de otro cliente solo porque el solicitante también tiene sesión iniciada.

## Ejemplo de código

```ts title="src/lib/permissions.ts"
export type Role = 'admin' | 'editor' | 'viewer';

export type Action =
	| 'notes:read'
	| 'notes:write'
	| 'notes:delete'
	| 'users:manage';

const ROLE_PERMISSIONS: Record<Role, Set<Action>> = {
	admin: new Set(['notes:read', 'notes:write', 'notes:delete', 'users:manage']),
	editor: new Set(['notes:read', 'notes:write', 'notes:delete']),
	viewer: new Set(['notes:read']),
};

export function can(role: Role, action: Action): boolean {
	return ROLE_PERMISSIONS[role].has(action);
}

export function canAccessOwnedResource(
	actor: { id: string; role: Role },
	ownerId: string,
	action: Action
): boolean {
	if (!can(actor.role, action)) return false;
	return actor.role === 'admin' || actor.id === ownerId;
}
```

## Explicación del código

1. `ROLE_PERMISSIONS`: matriz declarativa fácil de auditar y extender.
2. `canAccessOwnedResource`: permite la operación solo si el rol tiene permiso **y** el usuario es propietario (o `admin`).

## Aplicación práctica

Aplica el filtro `WHERE id = ? AND user_id = ?` directamente en las consultas SQL de D1 para reducir aún más el margen de error humano.

## Errores habituales

- **Permitir `role` editable desde `PATCH /api/users/me`** (escalada de privilegios).
- **Exponer IDs secuenciales sin comprobación de propiedad**.

## Buenas prácticas

- Deniega por defecto cualquier acción no declarada en `ROLE_PERMISSIONS`.
- Registra en logs los eventos administrativos sensibles (cambios de rol, borrado de usuarios).

## Ejercicio propuesto

Añade un rol `'support'` con permiso únicamente de lectura (`notes:read`) sobre todos los recursos pero sin permiso de escritura ni borrado, y comprueba el resultado de `canAccessOwnedResource`.

## Resumen

Un control de acceso sólido combina una matriz RBAC clara con comprobaciones de propiedad de cada registro tanto en la capa de servicio como en el `WHERE` de SQL.

## Documentación oficial

- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html)
