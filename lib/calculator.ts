import type { calculatorFields } from "./cms/page-fields";
import type { Resolved, Values } from "./cms/fields";

// Fórmulas de la calculadora de ahorro. Los valores vienen del CMS o de
// content/site-data.ts; las fórmulas solo se cambian aquí.

type Settings = Resolved<typeof calculatorFields>;
type NumberKey = { [K in keyof Settings]: Settings[K] extends number | null ? K : never }[keyof Settings];

/** Valores completos, listos para calcular. */
export type CalculatorSettings = Record<NumberKey, number> & { lugar: string };

/** `undefined` si falta algún valor, como en un borrador incompleto. */
export function completeSettings(data: Settings | Values<typeof calculatorFields>): CalculatorSettings | undefined {
  const { factura, factura_min, factura_max, tarifa, cobertura, horas_sol, rendimiento, panel, area, emisiones, lugar } = data;
  const numbers = { factura, factura_min, factura_max, tarifa, cobertura, horas_sol, rendimiento, panel, area, emisiones };
  if (Object.values(numbers).some((value) => value === null)) return undefined;
  return { ...(numbers as Record<NumberKey, number>), lugar };
}

export type Period = "dia" | "mes" | "ano";

export const periodLabel: Record<Period, string> = { dia: "Por día", mes: "Por mes", ano: "Por año" };
const periodFactor: Record<Period, number> = { dia: 1 / 30, mes: 1, ano: 12 };

type Inputs = { bill: number; tariff: number; coverage: number; period: Period };

export function estimate(settings: CalculatorSettings, { bill, tariff, coverage, period }: Inputs) {
  const monthlyKwh = tariff > 0 ? bill / tariff : 0;
  const targetKwh = monthlyKwh * (coverage / 100);
  const kwp = targetKwh / (settings.horas_sol * 30 * settings.rendimiento);
  const factor = periodFactor[period];

  return {
    monthlyKwh,
    kwp,
    panels: Math.ceil((kwp * 1000) / settings.panel),
    area: kwp * settings.area,
    savings: targetKwh * tariff * factor,
    generation: targetKwh * factor,
    co2Kg: targetKwh * settings.emisiones * factor,
  };
}
