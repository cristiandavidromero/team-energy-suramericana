import type { Metadata } from "next";

import { SolutionsView } from "@/components/sections/solutions-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/soluciones", (await getSection("pagina_soluciones")).buscadores);
}

export default async function SolutionsPage() {
  const [content, home] = await Promise.all([getSection("pagina_soluciones"), getSection("pagina_inicio")]);
  return <SolutionsView content={content} process={home.proceso} />;
}
