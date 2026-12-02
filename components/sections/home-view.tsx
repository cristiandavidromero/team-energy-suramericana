import { Section, SectionHeader } from "@/components/primitives/section";
import type { PublicData } from "@/lib/server/site-content";

import { EntitiesCarousel } from "./entities-carousel";
import { HomeCalculator } from "./home-calculator";
import { HomeHero } from "./home-hero";
import { HomeImpact } from "./home-impact";
import { HomeProcess } from "./home-process";
import { HomeProjects } from "./home-projects";
import { HomeResults } from "./home-results";
import { HomeSegments } from "./home-segments";
import { HomeServices } from "./home-services";
import { HomeTestimonials } from "./home-testimonials";
import { HomeVideos } from "./home-videos";
import { HomeWhySolar } from "./home-why-solar";

type HomeViewProps = {
  content: PublicData["pagina_inicio"];
  entities: PublicData["entidades"];
  calculator: PublicData["calculadora"];
  audiences: PublicData["pagina_soluciones"]["publicos"];
  projectsIntro: PublicData["pagina_proyectos"];
};

/**
 * Inicio. Lo usan el sitio y la vista previa del CMS. La estructura se inspira
 * en sitios de energía premiados (ver CLAUDE.md, rediseño): hero
 * cinematográfico → impacto (bento) → calculadora → resultados (si hay casos) →
 * contexto → segmentos → servicios → proyectos → testimonios (si hay) →
 * proceso. El llamado final está en el footer.
 */
export function HomeView({ content, entities, calculator, audiences, projectsIntro }: HomeViewProps) {
  return (
    <>
      <HomeHero content={content.portada} />
      <HomeImpact content={content.impacto} />
      <EntitiesCarousel content={entities} />
      <HomeCalculator intro={content.calculadora} settings={calculator} />
      <HomeResults />
      <HomeWhySolar content={content.contexto} />
      <Section tone="paper" aria-labelledby="segmentos">
        <SectionHeader
          id="segmentos"
          kicker={content.publicos.etiqueta}
          title={content.publicos.titulo}
          className="mb-12 lg:mb-16"
        />
        <HomeSegments segments={audiences} />
      </Section>
      <HomeServices content={content.servicios} />
      <HomeProjects intro={projectsIntro} />
      <HomeTestimonials />
      <HomeVideos content={content.videos} />
      <HomeProcess content={content.proceso} guarantees={content.garantias} />
    </>
  );
}
