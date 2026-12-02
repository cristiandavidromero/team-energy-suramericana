import { Section } from "@/components/primitives/section";
import { completeSettings, estimate, type CalculatorSettings } from "@/lib/calculator";
import type { PublicData } from "@/lib/server/site-content";

/** Facturas de ejemplo, no de clientes. */
const bills = [500_000, 3_500_000, 20_000_000];

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const decimal = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

function rows(settings: CalculatorSettings, bill: number) {
  const { tarifa: tariff, cobertura: coverage } = settings;
  const result = estimate(settings, { bill, tariff, coverage, period: "mes" });
  return [
    ["Sistema", `${decimal.format(result.kwp)} kWp`],
    ["Paneles", decimal.format(result.panels)],
    ["Área", `${decimal.format(result.area)} m²`],
    ["Ahorro al mes", cop.format(result.savings)],
    ["CO₂ evitado al mes", `${decimal.format(result.co2Kg)} kg`],
  ];
}

type CalculatorCheckProps = { published: PublicData["calculadora"]; draft: PublicData["calculadora"] };

/** Compara los resultados publicados con los del borrador, antes de publicarlo. */
export function CalculatorCheck({ published, draft }: CalculatorCheckProps) {
  const before = completeSettings(published);
  const after = completeSettings(draft);

  return (
    <Section tone="paper" aria-labelledby="comparar-calculadora">
      <h1 id="comparar-calculadora" className="text-headline">
        Compare los resultados antes de publicar
      </h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Son facturas de ejemplo, con la tarifa y la cobertura de cada versión. Esta tabla no aparece en el
        sitio.
      </p>
      {before && after ? (
        <div className="mt-10 grid gap-10 lg:grid-cols-3">
          {bills.map((bill) => {
            const next = rows(after, bill);
            return (
              <div
                key={bill}
                role="region"
                tabIndex={0}
                aria-label={`Factura de ${cop.format(bill)}`}
                className="overflow-x-auto"
              >
                <table className="w-full border-collapse text-left text-sm">
                  <caption className="mb-3 text-left text-base font-semibold">Factura de {cop.format(bill)}</caption>
                  <thead>
                    <tr className="border-y border-border">
                      <th scope="col" className="py-3 pr-4 font-medium">
                        Dato
                      </th>
                      <th scope="col" className="py-3 pr-4 text-right font-medium">
                        Publicado
                      </th>
                      <th scope="col" className="py-3 text-right font-medium">
                        Borrador
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows(before, bill).map(([label, value], i) => {
                      const changed = value !== next[i][1];
                      return (
                        <tr key={label}>
                          <th scope="row" className="py-3 pr-4 font-normal text-muted-foreground">
                            {label}
                          </th>
                          <td className="py-3 pr-4 text-right font-mono whitespace-nowrap">{value}</td>
                          <td className="py-3 text-right font-mono whitespace-nowrap">
                            {next[i][1]}
                            {changed && <span className="block font-sans text-xs text-sun-300">Cambia</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="mt-10">Complete todos los números del borrador para comparar los resultados.</p>
      )}
    </Section>
  );
}
