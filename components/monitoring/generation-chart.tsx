"use client";

import { useState } from "react";

import type { DayPoint } from "@/lib/monitoring/series";
import { cn } from "@/lib/utils";

type ChartPoint = DayPoint & { label: string; value: string };

/** Máximo "redondo" del eje y su paso: 1, 2, 2,5 o 5 por potencia de 10, en cuatro tramos. */
function niceScale(max: number) {
  if (max <= 0) return { top: 4, step: 1 };
  const rough = max / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= rough)!;
  return { top: step * Math.ceil(max / step), step };
}

const tick = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/**
 * Energía de cada día, en columnas. Un día sin lectura no es una columna en 0:
 * es una marca baja y gris con "Sin datos". Una sola parada de tabulador; las
 * flechas recorren los días.
 */
export function GenerationChart({ points, name }: { points: ChartPoint[]; name: string }) {
  const [active, setActive] = useState<number>();
  const values = points.map((point) => (point.wh ?? 0) / 1000);
  const { top, step } = niceScale(Math.max(...values));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const shown = active ?? points.length - 1;
  const current = points[shown];

  function onKeyDown(event: React.KeyboardEvent) {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, Home: -shown, End: points.length - 1 - shown };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setActive(Math.min(points.length - 1, Math.max(0, shown + moves[event.key])));
  }

  return (
    <figure className="mt-6">
      <div
        role="group"
        tabIndex={0}
        aria-roledescription="gráfica"
        aria-label={`Energía por día de ${name}, últimos ${points.length} días. Use las flechas para recorrer los días.`}
        onKeyDown={onKeyDown}
        onFocus={() => setActive((value) => value ?? points.length - 1)}
        onBlur={() => setActive(undefined)}
        onPointerLeave={() => setActive(undefined)}
        className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/60"
      >
        {/* Lectura del día señalado: el valor primero, la fecha después. */}
        <p aria-live="polite" className="mb-4 min-h-12">
          <span className={cn("block font-mono text-lg", current.wh === null ? "text-muted-foreground" : "text-foreground")}>
            {current.value}
          </span>
          <span className="block text-sm text-muted-foreground">{current.label}</span>
        </p>
        <div className="grid grid-cols-[3.5rem_1fr] gap-2">
          <div className="relative h-56 text-right font-mono text-xs text-muted-foreground tabular-nums">
            {ticks.map((value) => (
              <span key={value} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(value / top) * 100}%` }}>
                {tick.format(value)}
              </span>
            ))}
          </div>
          <div className="relative h-56">
            {ticks.map((value) => (
              <span
                key={value}
                aria-hidden
                className="absolute inset-x-0 h-px bg-white/10"
                style={{ bottom: `${(value / top) * 100}%` }}
              />
            ))}
            <ol className="absolute inset-0 flex items-end gap-0.5">
              {points.map((point, index) => (
                <li
                  key={point.day}
                  aria-hidden
                  onPointerEnter={() => setActive(index)}
                  className="flex h-full min-w-0 flex-1 items-end justify-center"
                >
                  {point.wh === null ? (
                    <span className={cn("h-1 w-full max-w-6 rounded-sm bg-white/25", index === shown && active !== undefined && "bg-white/60")} />
                  ) : (
                    <span
                      className={cn(
                        "w-full max-w-6 rounded-t-[4px] bg-sun-500 transition-[filter] duration-150",
                        index === shown && active !== undefined && "brightness-125",
                      )}
                      style={{ height: `${Math.max((values[index] / top) * 100, 0.5)}%` }}
                    />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div aria-hidden className="mt-2 ml-[4rem] flex justify-between text-xs text-muted-foreground">
          <span>{points[0].label}</span>
          <span>{points.at(-1)!.label}</span>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-muted-foreground">
        kWh por día. Las marcas grises bajas son días sin datos.
      </figcaption>
    </figure>
  );
}
