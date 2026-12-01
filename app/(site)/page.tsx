import type { Metadata } from "next";

import { HomeView } from "@/components/sections/home-view";
import { site } from "@/content/site";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  const company = await getSection("empresa");
  return { title: { absolute: `${site.name} | ${company.titulo_buscadores}` } };
}

export default async function HomePage() {
  const [content, entities, calculator, solutions, projectsIntro] = await Promise.all([
    getSection("pagina_inicio"),
    getSection("entidades"),
    getSection("calculadora"),
    getSection("pagina_soluciones"),
    getSection("pagina_proyectos"),
  ]);

  return (
    <HomeView
      content={content}
      entities={entities}
      calculator={calculator}
      audiences={solutions.publicos}
      projectsIntro={projectsIntro}
    />
  );
}
