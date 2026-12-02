"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import { InfoIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { estimate, periodLabel, type CalculatorSettings, type Period } from "@/lib/calculator";
import { cn } from "@/lib/utils";

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const num = (digits = 0) => new Intl.NumberFormat("es-CO", { maximumFractionDigits: digits });

/** Escala logarítmica para el control de la factura. */
function billScale({ factura_min: min, factura_max: max }: CalculatorSettings) {
  return {
    toSlider: (value: number) => (Math.log(value / min) / Math.log(max / min)) * 1000,
    fromSlider: (position: number) => {
      const raw = min * Math.pow(max / min, position / 1000);
      const step = raw < 1_000_000 ? 10_000 : raw < 10_000_000 ? 50_000 : 250_000;
      return Math.min(max, Math.max(min, Math.round(raw / step) * step));
    },
  };
}

export function SavingsCalculator({ settings: d }: { settings: CalculatorSettings }) {
  const { toSlider, fromSlider } = billScale(d);
  const [bill, setBill] = useState(d.factura);
  const [tariff, setTariff] = useState(d.tarifa);
  const [coverage, setCoverage] = useState(d.cobertura);
  const [period, setPeriod] = useState<Period>("mes");
  const ids = { tariff: useId(), result: useId() };

  const r = useMemo(
    () => estimate(d, { bill, tariff, coverage, period }),
    [d, bill, tariff, coverage, period],
  );

  const co2 = r.co2Kg >= 1000 ? `${num(1).format(r.co2Kg / 1000)} t` : `${num(0).format(r.co2Kg)} kg`;
  const contactHref = `/contacto?consumo=${encodeURIComponent(`${num(0).format(r.monthlyKwh)} kWh/mes (factura ${cop.format(bill)})`)}`;

  return (
    <div className="grid overflow-hidden rounded-3xl border border-white/10 bg-card lg:grid-cols-[1fr_1.15fr]">
      {/* Entradas */}
      <div className="flex flex-col gap-9 p-7 sm:p-10">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm font-semibold">Factura mensual de energía</span>
            <output className="font-heading text-2xl font-bold text-sun-500" data-numeric>
              {cop.format(bill)}
            </output>
          </div>
          <Slider
            className="mt-5"
            min={0}
            max={1000}
            value={toSlider(bill)}
            onValueChange={(v) => setBill(fromSlider(Array.isArray(v) ? v[0] : v))}
            thumbLabel="Factura mensual de energía"
            getAriaValueText={() => cop.format(bill)}
          />
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>{cop.format(d.factura_min)}</span>
            <span>{cop.format(d.factura_max)}</span>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <span className="text-sm font-semibold">Cobertura con energía solar</span>
            <output className="font-heading text-2xl font-bold text-sun-500" data-numeric>
              {coverage}&nbsp;%
            </output>
          </div>
          <Slider
            className="mt-5"
            min={Math.min(30, d.cobertura)}
            max={100}
            step={5}
            value={coverage}
            onValueChange={(v) => setCoverage(Array.isArray(v) ? v[0] : v)}
            thumbLabel="Cobertura con energía solar"
            getAriaValueText={() => `${coverage} %`}
          />
        </div>

        <div>
          <label htmlFor={ids.tariff} className="text-sm font-semibold">
            Tarifa por kWh (aparece en su factura)
          </label>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-muted-foreground">$</span>
            <input
              id={ids.tariff}
              type="number"
              inputMode="numeric"
              min={100}
              max={Math.max(3000, d.tarifa)}
              step={10}
              value={tariff}
              onChange={(e) => setTariff(Math.max(0, Number(e.target.value) || 0))}
              className="h-11 w-32 rounded-md border border-input bg-background px-3.5 font-mono text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            />
            <span className="text-sm text-muted-foreground">COP/kWh</span>
          </div>
        </div>

        <details className="group rounded-xl border border-white/10 p-4 text-sm text-muted-foreground">
          <summary className="flex cursor-pointer list-none items-center gap-2 font-medium text-foreground">
            <InfoIcon className="size-4 text-sun-500" aria-hidden />
            Supuestos de la estimación
          </summary>
          <ul className="mt-3 flex flex-col gap-1.5 leading-relaxed">
            <li>Horas de sol pico: {num(2).format(d.horas_sol)} kWh/m² al día (referencia {d.lugar}).</li>
            <li>Rendimiento del sistema: {num(1).format(d.rendimiento * 100)}&nbsp;%.</li>
            <li>Paneles de {num(0).format(d.panel)}&nbsp;W y unos {num(1).format(d.area)}&nbsp;m² de cubierta por kWp.</li>
            <li>Factor de emisión de la red: {num(3).format(d.emisiones)} kg CO₂/kWh.</li>
          </ul>
        </details>
      </div>

      {/* Resultados */}
      <div
        id={ids.result}
        aria-live="polite"
        className="relative isolate flex flex-col gap-8 bg-navy-900 p-7 sm:p-10"
      >
        <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
        <div
          aria-hidden
          className="absolute -top-24 -right-24 -z-10 size-80 rounded-full bg-[radial-gradient(closest-side,rgb(245_166_35/0.3),transparent)]"
        />

        <div role="radiogroup" aria-label="Periodo" className="flex w-fit gap-1 rounded-full border border-white/15 p-1">
          {(Object.keys(periodLabel) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                "h-9 rounded-full px-4 text-sm font-medium transition-colors",
                period === p ? "bg-sun-500 text-navy-950" : "text-white/70 hover:text-white",
              )}
            >
              {periodLabel[p]}
            </button>
          ))}
        </div>

        <div>
          <p className="text-sm text-white/65">Ahorro estimado {periodLabel[period].toLowerCase()}</p>
          <p
            className="mt-2 font-heading text-[clamp(2.75rem,1.5rem+4vw,5rem)] leading-none font-extrabold tracking-[-0.035em] text-sun-500 [font-stretch:112%]"
            data-numeric
          >
            {cop.format(r.savings)}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10">
          <Stat label="Sistema sugerido" value={`${num(1).format(r.kwp)} kWp`} />
          <Stat label={`Generación ${periodLabel[period].toLowerCase()}`} value={`${num(0).format(r.generation)} kWh`} />
          <Stat label="Paneles aprox." value={`${num(0).format(r.panels)} × ${num(0).format(d.panel)} W`} />
          <Stat label="Área de cubierta" value={`${num(0).format(r.area)} m²`} />
          <Stat label={`CO₂ evitado ${periodLabel[period].toLowerCase()}`} value={co2} wide />
        </dl>

        <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link href={contactHref} className={buttonVariants({ size: "lg", className: "h-13" })}>
            Solicitar evaluación con estos datos
          </Link>
          <p className="text-xs leading-snug text-white/50">
            Estimación indicativa. El diseño real depende de su consumo, cubierta y operador de red.
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn("bg-navy-950/80 p-5", wide && "col-span-2")}>
      <dt className="text-xs text-white/55">{label}</dt>
      <dd className="mt-1.5 font-mono text-lg font-medium whitespace-nowrap text-white" data-numeric>
        {value}
      </dd>
    </div>
  );
}
