import { Section, SectionHeader } from "@/components/primitives/section";
import { completeSettings } from "@/lib/calculator";
import type { PublicData } from "@/lib/server/site-content";

import { SavingsCalculator } from "./savings-calculator";

type HomeCalculatorProps = {
  intro: PublicData["pagina_inicio"]["calculadora"];
  settings: PublicData["calculadora"];
};

export function HomeCalculator({ intro, settings }: HomeCalculatorProps) {
  // Solo puede faltar un valor en la vista previa de un borrador.
  const complete = completeSettings(settings);

  return (
    <Section id="calculadora" aria-labelledby="calculadora-title" className="scroll-mt-20">
      <SectionHeader
        id="calculadora-title"
        kicker={intro.etiqueta}
        title={intro.titulo}
        lead={intro.texto}
      />
      <div className="mt-12 lg:mt-14">
        {complete && <SavingsCalculator settings={complete} />}
      </div>
    </Section>
  );
}
