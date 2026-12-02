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

/** "cliente" se asigna al invitar a una persona a su empresa. "referidor", en la fase 6. */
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
  finanzas: { label: "Finanzas", description: "Registra los pagos de los proyectos de clientes." },
  soporte: { label: "Soporte", description: "Atiende los casos de soporte de los clientes." },
  cliente: { label: "Cliente", description: "Consulta sus proyectos y crea casos de soporte." },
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
  /** Empresas, sus usuarios y la asignación de proyectos. No permite ver los datos de los proyectos. */
  "clientes.gestionar",
  /** Solo los proyectos privados que la persona tiene asignados. */
  "proyectos_privados.gestionar",
  /** Portal del cliente. Los datos dependen de su empresa. */
  "portal.entrar",
  /** Pagos de todos los proyectos de clientes. No permite ver sus documentos. */
  "pagos.gestionar",
  /** Casos de soporte de todos los clientes. No permite ver sus documentos. */
  "soporte.atender",
] as const;

export type Permission = (typeof permissions)[number];

const staffBase: readonly Permission[] = ["panel.entrar"];

const rolePermissions: Record<Role, readonly Permission[]> = {
  administrador: [...staffBase, "usuarios.ver", "usuarios.gestionar", "auditoria.ver", "clientes.gestionar"],
  editor: [...staffBase, "contenido.ver", "contenido.editar", "archivos.gestionar"],
  // Publica lo que otra persona preparó. Para editar también necesita el rol de Editor.
  publicador: [...staffBase, "contenido.ver", "contenido.publicar"],
  gestor_proyectos: [...staffBase, "proyectos_privados.gestionar"],
  comercial: staffBase,
  finanzas: [...staffBase, "pagos.gestionar"],
  soporte: [...staffBase, "soporte.atender"],
  cliente: ["portal.entrar"],
  referidor: [],
};

export function permissionsFor(roles: readonly Role[]): ReadonlySet<Permission> {
  return new Set(roles.flatMap((role) => rolePermissions[role]));
}

export function isStaffRole(value: unknown): value is StaffRole {
  return (staffRoles as readonly unknown[]).includes(value);
}
