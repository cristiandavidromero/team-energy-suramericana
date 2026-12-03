import type { Permission } from "@/lib/roles";

// Secciones del panel, agrupadas. Las usan el menú lateral y la página de inicio.

/** Con varios permisos, basta con tener uno. */
export type AdminSection = { label: string; href: string; permission: Permission | Permission[]; description: string };

export const canOpen = (permissions: ReadonlySet<Permission>, section: Pick<AdminSection, "permission">) =>
  [section.permission].flat().some((permission) => permissions.has(permission));

export const adminGroups: { title: string; sections: AdminSection[] }[] = [
  {
    title: "Sitio web",
    sections: [
      {
        label: "Proyectos",
        href: "/admin/proyectos",
        permission: "contenido.ver",
        description: "Los proyectos que se muestran al público.",
      },
      {
        label: "Contenido",
        href: "/admin/contenido",
        permission: "contenido.ver",
        description: "Textos, artículos, cursos, videos y demás secciones del sitio.",
      },
      {
        label: "Fotos y videos",
        href: "/admin/archivos",
        permission: "contenido.ver",
        description: "La biblioteca de archivos del sitio.",
      },
    ],
  },
  {
    title: "Clientes",
    sections: [
      {
        label: "Proyectos de clientes",
        href: "/admin/proyectos-clientes",
        permission: ["proyectos_privados.gestionar", "clientes.gestionar"],
        description: "Crear proyectos, cargar su información y dar acceso a las personas del cliente.",
      },
      {
        label: "Soporte",
        href: "/admin/soporte",
        permission: "soporte.atender",
        description: "Casos y preguntas de los clientes.",
      },
      {
        label: "Pagos",
        href: "/admin/pagos",
        permission: "pagos.gestionar",
        description: "Valores acordados y pagos de cada proyecto.",
      },
    ],
  },
  {
    title: "Referidos",
    sections: [
      {
        label: "Referidos",
        href: "/admin/referidos",
        permission: "referidos.gestionar",
        description: "Solicitudes para participar y prospectos recomendados.",
      },
      {
        label: "Comisiones",
        href: "/admin/comisiones",
        permission: "comisiones.gestionar",
        description: "Comisiones por solicitar, aprobar o pagar.",
      },
      {
        label: "Condiciones de referidos",
        href: "/admin/referidos/condiciones",
        permission: "referidos.condiciones",
        description: "Versiones de las condiciones del programa.",
      },
    ],
  },
  {
    title: "Equipo",
    sections: [
      {
        label: "Usuarios",
        href: "/admin/usuarios",
        permission: "usuarios.ver",
        description: "Crear usuarios, cambiar roles y quitar accesos.",
      },
      {
        label: "Auditoría",
        href: "/admin/auditoria",
        permission: "auditoria.ver",
        description: "Quién hizo cada cambio y cuándo.",
      },
      {
        label: "Mi cuenta",
        href: "/admin/cuenta",
        permission: "panel.entrar",
        description: "Su contraseña, sus sesiones y la verificación en dos pasos.",
      },
    ],
  },
];
