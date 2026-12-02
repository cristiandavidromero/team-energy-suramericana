import { formatChange, formatCop, formatKwh, type Comparison, type Result } from "@/lib/results";

// Colores validados entre sí y sobre navy (contraste y daltonismo).
const bars = [
  { key: "before", label: "Antes", color: "bg-[#4f86e8]" },
  { key: "after", label: "Después", color: "bg-[#c97e08]" },
] as const;

/** Las dos comparaciones de un caso. Van separadas: kWh y pesos no comparten escala. */
export function ResultMetrics({ result }: { result: Pick<Result, "energy" | "cost"> }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-md border border-white/10 bg-white/10 text-white md:grid-cols-2">
      <Metric title="Energía tomada de la red" data={result.energy} format={formatKwh} />
      <Metric title="Valor del servicio de energía" data={result.cost} format={formatCop} />
    </div>
  );
}

function Metric({
  title,
  data,
  format,
}: {
  title: string;
  data: Comparison;
  format: (value: number) => string;
}) {
  const change = formatChange(data.change);
  const max = Math.max(data.before, data.after);

  return (
    <div className="bg-navy-950 p-6 sm:p-9">
      <h3 className="font-medium text-white/80">{title}</h3>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-3" data-numeric>
        <span className="font-heading text-[clamp(2.75rem,2rem+3vw,4.75rem)] leading-none font-extrabold tracking-[-0.03em] [font-stretch:115%]">
          {change.value}
        </span>
        {change.direction && <span className="text-xl font-medium text-white/80">{change.direction}</span>}
      </p>

      <dl className="mt-9 flex flex-col gap-5">
        {bars.map((bar) => (
          <div key={bar.key}>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-white/75">{bar.label}</dt>
              <dd className="font-mono text-lg">{format(data[bar.key])}</dd>
            </div>
            <div aria-hidden className="mt-2 h-5 border-l border-white/40">
              <div
                className={`h-full rounded-r-sm ${bar.color}`}
                style={{ width: `${(data[bar.key] / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </dl>
      <p className="mt-5 text-sm text-white/65">Promedio cada 30 días</p>
    </div>
  );
}
