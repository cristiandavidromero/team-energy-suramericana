import { Section, SectionHeader } from "@/components/primitives/section";
import type { PublicData } from "@/lib/server/site-content";

import { ProcessTimeline } from "./process-timeline";

type HomeProcessProps = {
  content: PublicData["pagina_inicio"]["proceso"];
  guarantees: PublicData["pagina_inicio"]["garantias"];
};

export function HomeProcess({ content, guarantees }: HomeProcessProps) {
  return (
    <Section aria-labelledby="proceso">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <SectionHeader id="proceso" title={content.titulo} lead={content.texto} />
            <blockquote className="mt-10 max-w-md border-l-[3px] border-sun-500 pl-6 font-heading text-xl leading-snug font-semibold text-balance">
              {content.frase}
            </blockquote>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <ProcessTimeline steps={content.pasos} />
        </div>
      </div>

      <ul
        aria-label="Nuestras garantías"
        className="mt-24 grid gap-8 border-t border-border pt-10 sm:grid-cols-3 lg:mt-32"
      >
        {guarantees.map((item, i) => (
          <li key={i}>
            <h3 className="font-heading text-lg font-bold">{item.titulo}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{item.texto}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
