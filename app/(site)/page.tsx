import { HomeView } from "@/components/sections/home-view";
import { getSection } from "@/lib/server/site-content";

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
