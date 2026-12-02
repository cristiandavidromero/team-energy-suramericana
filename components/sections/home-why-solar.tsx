import { Section } from "@/components/primitives/section";
import type { PublicData } from "@/lib/server/site-content";

export function HomeWhySolar({ content }: { content: PublicData["pagina_inicio"]["contexto"] }) {
  const { cifras } = content;

  return (
    <Section aria-labelledby="por-que-solar">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-6">
          <h2 id="por-que-solar" className="text-eyebrow text-sun-500">
            {content.titulo}
          </h2>
          <p className="mt-5 font-heading text-[clamp(1.625rem,1.2rem+1.6vw,2.5rem)] leading-[1.15] font-semibold tracking-[-0.015em] text-balance">
            {content.problema}
          </p>
          <p className="mt-6 max-w-xl text-lead text-muted-foreground">{content.respuesta}</p>
        </div>

        <dl className="grid gap-x-10 sm:grid-cols-2 lg:col-span-6 lg:pt-2">
          {content.beneficios.map((benefit, i) => (
            <div key={i} className="border-t-2 border-sun-500 py-6 sm:pr-4">
              <dt className="text-title">{benefit.titulo}</dt>
              <dd className="mt-2 leading-relaxed text-muted-foreground">{benefit.texto}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Hoja de datos. Las cifras siempre llevan su fuente. */}
      <figure className="mt-20 overflow-hidden rounded-md border border-border bg-paper lg:mt-24">
        <figcaption className="flex flex-col gap-1 border-b border-border px-6 py-4 sm:flex-row sm:items-baseline sm:justify-between">
          <span className="font-heading text-lg font-bold">{cifras.titulo}</span>
          <span className="text-sm text-muted-foreground">{cifras.fuente_corta}</span>
        </figcaption>
        <table className="w-full text-left">
          <caption className="sr-only">
            Indicadores de eficiencia energética en Colombia. {cifras.fuente}
          </caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Valor</th>
              <th scope="col">Indicador</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {cifras.filas.map((row, i) => (
              <tr key={i} className="flex flex-col gap-1 px-6 py-5 sm:table-row sm:p-0">
                <td
                  data-numeric
                  className="font-heading text-2xl font-extrabold whitespace-nowrap text-sun-500 [font-stretch:110%] sm:w-[1%] sm:py-5 sm:pr-10 sm:pl-6 sm:text-3xl"
                >
                  {row.valor}
                </td>
                <td className="text-muted-foreground sm:py-5 sm:pr-6">{row.texto}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-border px-6 py-3 text-xs text-muted-foreground">{cifras.fuente}</p>
      </figure>
    </Section>
  );
}
