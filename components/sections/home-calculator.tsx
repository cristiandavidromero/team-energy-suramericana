import { Section, SectionHeader } from "@/components/primitives/section";

import { SavingsCalculator } from "./savings-calculator";

export function HomeCalculator() {
  return (
    <Section id="calculadora" aria-labelledby="calculadora-title" className="scroll-mt-20">
      <SectionHeader
        id="calculadora-title"
        kicker="Calculadora de ahorro"
        title="¿Cuánto podría ahorrar con energía solar?"
        lead="Mueva los controles con el valor de su factura. Le mostramos el sistema sugerido, la generación y el ahorro estimado por día, mes o año."
      />
      <div className="mt-12 lg:mt-14">
        <SavingsCalculator />
      </div>
    </Section>
  );
}
