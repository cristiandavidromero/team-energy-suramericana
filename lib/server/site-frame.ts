import "server-only";

import { getNews } from "./site-collections";
import { getSection } from "./site-content";

/** Datos del encabezado y el pie de página, para el sitio y la vista previa. */
export async function getSiteFrame() {
  const [company, solutions, news] = await Promise.all([
    getSection("empresa"),
    getSection("pagina_soluciones"),
    getNews(),
  ]);
  return { company, services: solutions.lineas, hasNews: news.length > 0 };
}
