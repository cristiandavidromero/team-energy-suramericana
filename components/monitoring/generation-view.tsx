import { formatMoment } from "@/lib/format-moment";
import { formatEnergy } from "@/lib/monitoring/series";
import { formatDay } from "@/lib/portal/format-day";
import { cn } from "@/lib/utils";
import type { Generation } from "@/lib/server/monitoring";

import { GenerationChart } from "./generation-chart";

const shortDay = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" });
const monthName = new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" });

const short = (day: string) => shortDay.format(new Date(`${day}T00:00:00Z`));
const month = (value: string) => {
  const text = monthName.format(new Date(`${value}-01T00:00:00Z`));
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** "Mi generación": una sección por fuente visible. */
export function GenerationView({ sources, headingLevel: Heading = "h2" }: { sources: Generation; headingLevel?: "h2" | "h3" }) {
  if (sources.length === 0) return <p className="text-muted-foreground">Sin datos de generación por ahora.</p>;
  return (
    <div className="flex flex-col gap-16">
      {sources.map((source) => {
        const tiles: [string, string, string?][] = [
          [
            "Últimos 30 días",
            formatEnergy(source.last30.wh),
            source.last30.missing > 0 ? `Sin datos de ${source.last30.missing} ${source.last30.missing === 1 ? "día" : "días"}` : undefined,
          ],
          ["Este mes", source.thisMonth === null ? "Sin datos" : formatEnergy(source.thisMonth)],
          ["Desde el inicio", formatEnergy(source.total), source.firstDay ? `Desde el ${formatDay(source.firstDay)}` : undefined],
        ];
        return (
          <section key={source.id} aria-label={source.name}>
            <Heading className="text-title break-words">{source.name}</Heading>
            <p className="mt-2 text-sm text-muted-foreground">
              {source.lastDay ? `Última lectura: ${formatDay(source.lastDay)}.` : "Todavía no hay lecturas."}
              {source.provider && ` Equipo: ${source.provider}.`} Fuente: archivo de la plataforma del fabricante, cargado por
              Team Energy{source.updatedAt ? ` el ${formatMoment(source.updatedAt)}` : "."}
            </p>
            {source.stale && source.lastDay && (
              <p role="note" className="mt-5 max-w-2xl rounded-md bg-sun-500/10 p-4">
                Los datos no están al día: la última lectura es del {formatDay(source.lastDay)}.
              </p>
            )}

            <dl className="mt-8 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-3">
              {tiles.map(([label, value, note]) => (
                <div key={label} className="bg-card p-6">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  {/* "Sin datos" no es una cifra: va en gris. */}
                  <dd className={cn("mt-2 font-heading text-2xl font-bold", value === "Sin datos" ? "text-muted-foreground" : "text-sun-500")}>
                    {value}
                  </dd>
                  {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
                </div>
              ))}
            </dl>

            <GenerationChart
              name={source.name}
              points={source.window.map((point) => ({
                ...point,
                label: formatDay(point.day),
                value: point.wh === null ? "Sin datos" : formatEnergy(point.wh),
              }))}
            />
            <p className="sr-only">
              Días visibles en la gráfica: del {short(source.window[0].day)} al {short(source.window.at(-1)!.day)}.
            </p>

            <details className="mt-6">
              <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
                Ver los datos en una tabla<span className="sr-only">: {source.name}</span>
              </summary>
              <div className="mt-4 grid gap-10 lg:grid-cols-2">
                <table className="w-full text-sm">
                  <caption className="mb-2 text-left font-medium">Últimos 30 días</caption>
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="py-2 font-normal">Día</th>
                      <th scope="col" className="py-2 text-right font-normal">Energía</th>
                    </tr>
                  </thead>
                  <tbody>
                    {source.window.toReversed().map((point) => (
                      <tr key={point.day} className="border-b border-border">
                        <td className="py-2">{formatDay(point.day)}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{point.wh === null ? "Sin datos" : formatEnergy(point.wh)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <table className="w-full self-start text-sm">
                  <caption className="mb-2 text-left font-medium">Por mes</caption>
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="py-2 font-normal">Mes</th>
                      <th scope="col" className="py-2 text-right font-normal">Energía</th>
                      <th scope="col" className="py-2 text-right font-normal">Días con datos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {source.months.slice(0, 24).map((item) => (
                      <tr key={item.month} className="border-b border-border">
                        <td className="py-2">{month(item.month)}</td>
                        <td className="py-2 text-right font-mono tabular-nums">{formatEnergy(item.wh)}</td>
                        <td className="py-2 text-right font-mono tabular-nums">
                          {item.days} de {item.daysInMonth}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        );
      })}
    </div>
  );
}
