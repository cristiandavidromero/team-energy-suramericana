// Supuestos de la calculadora de ahorro. Son valores de referencia, visibles
// y editables para el visitante; la empresa debe validarlos.
// TODO(confirmar): tarifa de referencia, HSP de Casanare y factor de emisión.

export const calculatorDefaults = {
  /** Factura mensual de energía en COP. */
  bill: 3_500_000,
  billMin: 200_000,
  billMax: 60_000_000,
  /** Tarifa de referencia en COP por kWh (el visitante la ajusta con su factura). */
  tariff: 900,
  /** Porcentaje del consumo que cubriría el sistema solar. */
  coverage: 80,
  /** Horas de sol pico promedio (kWh/m²/día) de referencia para Casanare. */
  peakSunHours: 4.5,
  /** Rendimiento global del sistema (pérdidas por temperatura, cableado, inversor). */
  performanceRatio: 0.8,
  /** Potencia de un panel de referencia, en W. */
  panelWatts: 550,
  /** Área aproximada por kWp instalado, en m². */
  areaPerKwp: 5,
  /** Factor de emisión de referencia de la red, en kg CO₂ por kWh. */
  emissionFactor: 0.126,
};

export type Period = "dia" | "mes" | "ano";

export const periodLabel: Record<Period, string> = { dia: "Por día", mes: "Por mes", ano: "Por año" };
const periodFactor: Record<Period, number> = { dia: 1 / 30, mes: 1, ano: 12 };

export function estimate({
  bill,
  tariff,
  coverage,
  peakSunHours = calculatorDefaults.peakSunHours,
  period,
}: {
  bill: number;
  tariff: number;
  coverage: number;
  peakSunHours?: number;
  period: Period;
}) {
  const d = calculatorDefaults;
  const monthlyKwh = tariff > 0 ? bill / tariff : 0;
  const targetKwh = monthlyKwh * (coverage / 100);
  const kwp = targetKwh / (peakSunHours * 30 * d.performanceRatio);
  const panels = Math.ceil((kwp * 1000) / d.panelWatts);
  const area = kwp * d.areaPerKwp;
  const f = periodFactor[period];

  return {
    monthlyKwh,
    kwp,
    panels,
    area,
    savings: targetKwh * tariff * f,
    generation: targetKwh * f,
    co2Kg: targetKwh * d.emissionFactor * f,
  };
}
