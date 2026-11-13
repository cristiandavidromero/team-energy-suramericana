import { Section } from "@/components/primitives/section";
import { whySolar } from "@/content/home";

export function HomeWhySolar() {
  const { context } = whySolar;

  return (
    <Section aria-labelledby="por-que-solar">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <h2 id="por-que-solar" className="text-eyebrow text-sun-700">
            {whySolar.title}
          </h2>
          <p className="mt-5 font-heading text-[clamp(1.625rem,1.2rem+1.6vw,2.5rem)] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">
            {whySolar.statement}
          </p>
          <p className="mt-6 max-w-xl text-lead text-muted-foreground">{whySolar.answer}</p>
        </div>

        <dl className="grid gap-x-10 sm:grid-cols-2 lg:col-span-6 lg:pt-2">
          {whySolar.benefits.map((benefit) => (
            <div key={benefit.title} className="border-t-2 border-navy-900 py-6 sm:pr-4">
              <dt className="text-title">{benefit.title}</dt>
              <dd className="mt-2 leading-relaxed text-muted-foreground">{benefit.text}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Hoja de datos con las cifras UPME */}
      <figure className="mt-20 overflow-hidden rounded-md border border-border bg-paper lg:mt-24">
        <figcaption className="flex flex-col gap-1 border-b border-border px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between">
          <span className="font-heading text-lg font-bold">{context.title}</span>
          <span className="text-sm text-muted-foreground">Fuente: UPME, proyecciones 2022–2030</span>
        </figcaption>
        <table className="w-full text-left">
          <caption className="sr-only">
            Indicadores de eficiencia energética en Colombia. {context.source}
          </caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Valor</th>
              <th scope="col">Indicador</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {context.rows.map((row) => (
              <tr key={row.label} className="flex flex-col gap-1 px-6 py-5 sm:table-row sm:p-0">
                <td
                  data-numeric
                  className="font-heading text-2xl font-extrabold whitespace-nowrap text-navy-900 [font-stretch:110%] sm:w-[1%] sm:py-5 sm:pr-10 sm:pl-6 sm:text-3xl"
                >
                  {row.value}
                </td>
                <td className="text-muted-foreground sm:py-5 sm:pr-6">{row.label}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-border px-6 py-3 text-xs text-muted-foreground">{context.source}</p>
      </figure>
    </Section>
  );
}
