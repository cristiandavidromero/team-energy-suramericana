// Nombres, menú y botones del sitio. El contacto y las redes están en
// content/site-data.ts y en el CMS.

export type NavItem = {
  label: string;
  href: `/${string}`;
  /** Submenú: desplegable en computador y lista debajo del enlace en celular. */
  children?: readonly { label: string; href: `/${string}` }[];
};

export const site = {
  name: "TEAM ENERGY SURAMÉRICA",
  legalName: "TEAM ENERGY SURAMÉRICA S.A.S.",
  locale: "es_CO",

  nav: [
    { label: "Inicio", href: "/" },
    { label: "Soluciones", href: "/soluciones" },
    { label: "Catálogo TESA", href: "/catalogo" },
    { label: "Proyectos", href: "/proyectos" },
    {
      label: "Academia",
      href: "/academia",
      children: [
        { label: "Videos educativos", href: "/academia/videos" },
        { label: "Artículos técnicos", href: "/academia/articulos" },
        { label: "Cursos y capacitaciones", href: "/academia/cursos" },
      ],
    },
    { label: "Nosotros", href: "/nosotros" },
    { label: "Contacto", href: "/contacto" },
  ] satisfies NavItem[],

  cta: {
    label: "Solicitar evaluación",
    longLabel: "Solicitar evaluación energética",
    href: "/contacto",
  },
  /**
   * Ingreso al portal de clientes y al panel del equipo. «/acceso/entrar» lleva
   * a quien ya inició sesión directo a su portal o al panel, y a los demás, al
   * formulario de ingreso.
   */
  portal: {
    label: "Portal de clientes",
    shortLabel: "Portal clientes",
    description: "Siga su proyecto: avance, documentos y soporte.",
    href: "/acceso/entrar",
  },
  /**
   * Correo que recibe los formularios si falta CONTACT_TO_EMAIL. Es fijo a
   * propósito: cambiar el correo público en el CMS no desvía las solicitudes
   * ni las facturas de los clientes.
   */
  formsEmail: "teamenergysuramerica@gmail.com",
} as const;
