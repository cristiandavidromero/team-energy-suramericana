// Datos centrales del sitio. Fuente: docs/brief.md §4.
// Cambiar aquí actualiza header, footer, contacto y metadatos.

export type NavItem = {
  label: string;
  href: `/${string}`;
  /** Submenú: desplegable en computador y lista debajo del enlace en celular. */
  children?: readonly { label: string; href: `/${string}` }[];
};

export type SocialNetwork = "instagram" | "facebook";

export type SocialLink = {
  network: SocialNetwork;
  label: string;
  href: string;
};

// TODO(confirmar): el brochure y la web anterior no coinciden.
//   Brochure: +57 320 760 6785 · teamenergycomercial@gmail.com
//   Web vieja: +57 322 760 6774 · teamenergysuramerica@gmail.com
// Se usan los del brochure (material más reciente) hasta confirmar.
const PHONE_E164 = "+573207606785";

export const site = {
  name: "TEAM ENERGY SURAMÉRICA",
  legalName: "TEAM ENERGY SURAMÉRICA S.A.S.",
  shortName: "TEAM ENERGY",
  tagline: "Energía que sostiene, soluciones que inspiran.",
  description:
    "Ingeniería solar fotovoltaica para empresas, fincas e industrias: diseño, suministro, instalación, puesta en marcha, legalización y almacenamiento BESS desde Yopal, Casanare.",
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

  contact: {
    phoneE164: PHONE_E164,
    phoneDisplay: "+57 320 760 6785",
    email: "teamenergycomercial@gmail.com",
    whatsappMessage:
      "Hola, TEAM ENERGY. Quiero solicitar una evaluación energética para mi proyecto.",
    address: {
      street: "Calle 24 #10-77",
      city: "Yopal",
      region: "Casanare",
      country: "Colombia",
    },
    // TODO(confirmar): días de atención.
    hours: "9:00 a. m. – 6:00 p. m.",
  },

  social: [
    {
      network: "instagram",
      label: "Instagram",
      href: "https://instagram.com/teamenergysuramerica",
    },
    {
      network: "facebook",
      label: "Facebook",
      href: "https://www.facebook.com/profile.php?id=61579110181485",
    },
    // TODO(confirmar): usuario de TikTok.
  ] satisfies SocialLink[],
} as const;

export function whatsappUrl(message: string = site.contact.whatsappMessage) {
  const number = site.contact.phoneE164.replace(/\D/g, "");
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function telUrl() {
  return `tel:${site.contact.phoneE164}`;
}

export function mapsUrl() {
  const { street, city, region, country } = site.contact.address;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${street}, ${city}, ${region}, ${country}`)}`;
}

export function mailUrl() {
  return `mailto:${site.contact.email}`;
}
