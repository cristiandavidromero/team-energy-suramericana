import { Section, SectionHeader } from "@/components/primitives/section";
import { EntitiesCarousel } from "@/components/sections/entities-carousel";
import { HomeCalculator } from "@/components/sections/home-calculator";
import { HomeHero } from "@/components/sections/home-hero";
import { HomeImpact } from "@/components/sections/home-impact";
import { HomeProcess } from "@/components/sections/home-process";
import { HomeProjects } from "@/components/sections/home-projects";
import { HomeResults } from "@/components/sections/home-results";
import { HomeSegments } from "@/components/sections/home-segments";
import { HomeServices } from "@/components/sections/home-services";
import { HomeVideos } from "@/components/sections/home-videos";
import { HomeWhySolar } from "@/components/sections/home-why-solar";
import { audienceImages, img } from "@/content/media";
import { audiences } from "@/content/solutions";

// Estructura inspirada en sitios de energía premiados (ver CLAUDE.md, rediseño):
// hero cinematográfico → impacto (bento) → calculadora → resultados (si hay casos) → contexto → segmentos →
// servicios → proyectos → proceso. El llamado final está en el footer.
export default function HomePage() {
  const segments = audiences.map((a) => {
    const photo = img(audienceImages[a.title] ?? "obra-urbana");
    return {
      title: a.title,
      text: a.text,
      bullets: a.bullets,
      image: { src: photo.src, alt: photo.alt, blurDataURL: photo.blurDataURL },
    };
  });

  return (
    <>
      <HomeHero />
      <HomeImpact />
      <EntitiesCarousel />
      <HomeCalculator />
      <HomeResults />
      <HomeWhySolar />
      <Section tone="paper" aria-labelledby="segmentos">
        <SectionHeader
          id="segmentos"
          kicker="Para quién trabajamos"
          title="Una solución para cada operación."
          className="mb-12 lg:mb-16"
        />
        <HomeSegments segments={segments} />
      </Section>
      <HomeServices />
      <HomeProjects />
      <HomeVideos />
      <HomeProcess />
    </>
  );
}
