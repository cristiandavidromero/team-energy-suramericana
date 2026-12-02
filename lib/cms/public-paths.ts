import type { ContentType } from "./type-names";

// Dónde se ve cada contenido en el sitio y cómo se agrupa en el panel.

const withOwnPage: Partial<Record<ContentType, string>> = {
  proyecto: "/proyectos/",
  producto: "/catalogo/",
  articulo: "/academia/articulos/",
  curso: "/academia/cursos/",
  noticia: "/noticias/",
  resultado: "/resultados#",
};

const pages: Partial<Record<ContentType, string>> = {
  video: "/academia/videos",
  testimonio: "/#testimonios",
  empresa: "/contacto",
  pagina_inicio: "/",
  pagina_soluciones: "/soluciones",
  pagina_proyectos: "/proyectos",
  pagina_nosotros: "/nosotros",
  pagina_contacto: "/contacto",
  pagina_catalogo: "/catalogo",
  pagina_academia: "/academia",
  pagina_resultados: "/resultados",
  pagina_noticias: "/noticias",
  entidades: "/#entidades",
  calculadora: "/#calculadora",
};

/** Los contenidos con dirección propia, como /catalogo/tesa-3000. */
export function ownPagePrefix(type: ContentType) {
  return withOwnPage[type];
}

/** Dirección pública de un contenido. */
export function publicPath(type: ContentType, slug: string) {
  const prefix = withOwnPage[type];
  return prefix ? `${prefix}${slug}` : (pages[type] ?? "/");
}

/** Página del panel donde se edita un contenido. */
export function adminPath(type: ContentType, entryId?: string) {
  const base = type === "proyecto" ? "/admin/proyectos" : `/admin/contenido/${type}`;
  return entryId ? `${base}/${entryId}` : base;
}

export function previewPath(type: ContentType, entryId: string, revisionId: string) {
  return `/vista-previa/${type}/${entryId}/${revisionId}`;
}

/** Orden y grupos del panel. Los proyectos tienen su propia entrada en el menú. */
export const contentGroups: { title: string; types: ContentType[] }[] = [
  { title: "Páginas", types: ["pagina_inicio", "pagina_soluciones", "pagina_nosotros", "pagina_contacto"] },
  { title: "Empresa", types: ["empresa", "entidades", "testimonio", "calculadora"] },
  { title: "Proyectos y resultados", types: ["pagina_proyectos", "resultado", "pagina_resultados"] },
  { title: "Catálogo", types: ["producto", "pagina_catalogo"] },
  { title: "Academia", types: ["articulo", "video", "curso", "pagina_academia"] },
  { title: "Noticias", types: ["noticia", "pagina_noticias"] },
];
