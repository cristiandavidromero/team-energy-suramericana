// Roles y permisos de la plataforma (docs/plan-plataforma.md, sección 5).
// Sin acceso a la base: se puede usar en el navegador, pero ocultar un botón
// no es seguridad. El permiso siempre se comprueba en los servicios.

export const staffRoles = [
  "administrador",
  "editor",
  "publicador",
  "gestor_proyectos",
  "comercial",
  "finanzas",
  "soporte",
] as const;

/** Los roles externos se podrán asignar cuando existan sus portales (fases 4 y 6). */
export const externalRoles = ["cliente", "referidor"] as const;

export const roleNames = [...staffRoles, ...externalRoles] as const;

export type StaffRole = (typeof staffRoles)[number];
export type Role = (typeof roleNames)[number];

export const roleInfo: Record<Role, { label: string; description: string }> = {
  administrador: { label: "Administrador", description: "Gestiona usuarios y permisos, y consulta la auditoría." },
  editor: { label: "Editor", description: "Crea y edita borradores del sitio." },
  publicador: { label: "Publicador", description: "Revisa, publica, oculta y restaura contenido." },
  gestor_proyectos: { label: "Gestor de proyectos", description: "Actualiza los proyectos privados que tiene asignados." },
  comercial: { label: "Comercial", description: "Revisa prospectos y actualiza su avance." },
  finanzas: { label: "Finanzas", description: "Registra pagos y gestiona comisiones." },
  soporte: { label: "Soporte", description: "Atiende los casos que tiene asignados." },
  cliente: { label: "Cliente", description: "Consulta sus proyectos." },
  referidor: { label: "Referidor", description: "Registra prospectos y consulta los suyos." },
};

/** Cada fase agrega aquí sus permisos. */
export const permissions = [
  "panel.entrar",
  "usuarios.ver",
  "usuarios.gestionar",
  "auditoria.ver",
  "contenido.ver",
  "contenido.editar",
  "contenido.publicar",
  "archivos.gestionar",
] as const;

export type Permission = (typeof permissions)[number];

const staffBase: readonly Permission[] = ["panel.entrar"];

const rolePermissions: Record<Role, readonly Permission[]> = {
  administrador: [...staffBase, "usuarios.ver", "usuarios.gestionar", "auditoria.ver"],
  editor: [...staffBase, "contenido.ver", "contenido.editar", "archivos.gestionar"],
  // Publica lo que otra persona preparó. Para editar también necesita el rol de Editor.
  publicador: [...staffBase, "contenido.ver", "contenido.publicar"],
  gestor_proyectos: staffBase,
  comercial: staffBase,
  finanzas: staffBase,
  soporte: staffBase,
  cliente: [],
  referidor: [],
};

export function permissionsFor(roles: readonly Role[]): ReadonlySet<Permission> {
  return new Set(roles.flatMap((role) => rolePermissions[role]));
}

export function isStaffRole(value: unknown): value is StaffRole {
  return (staffRoles as readonly unknown[]).includes(value);
}
