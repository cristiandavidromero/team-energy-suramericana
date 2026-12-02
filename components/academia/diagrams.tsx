import type { DiagramName } from "@/lib/cms/markdown";

// Esquemas de la Academia, al estilo de un diagrama unifilar.
// `ChapterCover`: versión sin texto para la portada. `Diagram`: versión con rótulos.

type SymbolName = "panel" | "inverter" | "board" | "meter" | "grid" | "load" | "battery";

/** Símbolo de 56×56 centrado en (x, y). */
function Glyph({ name, x, y }: { name: SymbolName; x: number; y: number }) {
  const solar = name === "panel";
  return (
    <g
      transform={`translate(${x - 28} ${y - 28})`}
      fill="none"
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={solar ? "stroke-sun-500" : "stroke-white/80"}
    >
      <rect width={56} height={56} rx={4} className="fill-navy-950" />
      {glyphPaths[name]}
    </g>
  );
}

const glyphPaths: Record<SymbolName, React.ReactNode> = {
  panel: <path d="M16 14h30l-6 28H10zM13 28h30M26 14l-6 28M36 14l-6 28" />,
  // Continua (líneas rectas) a alterna (onda)
  inverter: <path d="M8 48 48 8M12 14h14M12 20h14M30 40c3-8 6-8 8 0s5 8 8 0" />,
  board: <path d="M16 10h24v36H16zM22 18h12M22 25h12M22 32h12M22 39h12" />,
  meter: <path d="M28 12a16 16 0 1 0 0 32 16 16 0 0 0 0-32zM28 28l7-7M19 34h18" />,
  grid: <path d="M20 46 26 10h4l6 36M14 20h28M17 28h22M23 28l11 10M33 28 22 38" />,
  load: <path d="M10 46V26l12 8v-8l12 8v-8l12 8v12zM18 46v-6M28 46v-6M38 46v-6" />,
  battery: <path d="M10 18h34v22H10zM44 25h4v8h-4M18 24v10M25 24v10M32 24v10" />,
};

function Wire({ d, solar }: { d: string; solar?: boolean }) {
  return <path d={d} fill="none" strokeWidth={3} className={solar ? "stroke-sun-500" : "stroke-white/45"} />;
}

function Label({ x, y, children, muted }: { x: number; y: number; children: string; muted?: boolean }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      className={muted ? "fill-white/65 font-sans text-[27px] sm:text-[21px]" : "fill-white font-sans text-[28px] sm:text-[24px] font-semibold"}
    >
      {children}
    </text>
  );
}

/* ---------- Un día solar ---------- */

const DAY = { left: 20, right: 620, base: 270, top: 30 };

/** Curvas ilustrativas (0 a 1) según la hora; no son datos medidos. */
const solarAt = (hour: number) => (hour <= 6 || hour >= 18 ? 0 : Math.sin(((hour - 6) / 12) * Math.PI) ** 1.4);
const demandAt = (hour: number) =>
  0.24 + 0.22 * Math.exp(-(((hour - 10) / 4) ** 2)) + 0.3 * Math.exp(-(((hour - 19) / 2.4) ** 2));

const hours = Array.from({ length: 97 }, (_, i) => i / 4);
const dayX = (hour: number) => DAY.left + (hour / 24) * (DAY.right - DAY.left);
const dayY = (value: number) => DAY.base - value * (DAY.base - DAY.top);
const points = (curve: (hour: number) => number) =>
  hours.map((hour) => `${dayX(hour).toFixed(1)},${dayY(curve(hour)).toFixed(1)}`);
const line = (curve: (hour: number) => number) => `M${points(curve).join("L")}`;
const between = (upper: (hour: number) => number, lower: (hour: number) => number) =>
  `M${points(upper).join("L")}L${points(lower).reverse().join("L")}Z`;

const usedNow = (hour: number) => Math.min(solarAt(hour), demandAt(hour));

const dayPaths = {
  direct: between(usedNow, () => 0),
  surplus: between(solarAt, usedNow),
  imported: between(demandAt, usedNow),
  solar: line(solarAt),
  demand: line(demandAt),
};

function HatchPattern() {
  return (
    <pattern id="academia-excedente" width={10} height={10} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width={10} height={10} className="fill-sun-500/15" />
      <path d="M0 0v10" strokeWidth={5} className="stroke-sun-300" />
    </pattern>
  );
}

function DayCurves() {
  return (
    <>
      <defs>
        <HatchPattern />
      </defs>
      <path d={dayPaths.imported} className="fill-[#6aa0ff]/45" />
      <path d={dayPaths.direct} className="fill-sun-500" />
      <path d={dayPaths.surplus} fill="url(#academia-excedente)" />
      <path d={dayPaths.solar} fill="none" strokeWidth={3} className="stroke-sun-300" />
      <path d={dayPaths.demand} fill="none" strokeWidth={3} strokeDasharray="8 6" className="stroke-white" />
      <path d={`M${DAY.left} ${DAY.base}H${DAY.right}`} strokeWidth={2} className="stroke-white/45" />
    </>
  );
}

/* ---------- Tipos de sistema ---------- */

const systemTypes: { name: string; nodes: { symbol: SymbolName; label: string }[] }[] = [
  {
    name: "Conectado a la red",
    nodes: [
      { symbol: "panel", label: "Paneles" },
      { symbol: "load", label: "Equipos" },
      { symbol: "grid", label: "Red" },
    ],
  },
  {
    name: "Híbrido",
    nodes: [
      { symbol: "panel", label: "Paneles" },
      { symbol: "battery", label: "Baterías" },
      { symbol: "load", label: "Equipos" },
      { symbol: "grid", label: "Red" },
    ],
  },
  {
    name: "Aislado",
    nodes: [
      { symbol: "panel", label: "Paneles" },
      { symbol: "battery", label: "Baterías" },
      { symbol: "load", label: "Equipos" },
    ],
  },
];

/** Posición fija por símbolo, para comparar los tres sistemas en columnas. */
const typeX: Partial<Record<SymbolName, number>> = { panel: 70, battery: 220, load: 370, grid: 520 };

function TypeRow({ nodes, y }: { nodes: { symbol: SymbolName }[]; y: number }) {
  const xs = nodes.map((node) => typeX[node.symbol] ?? 0);
  return (
    <>
      <Wire d={`M${xs[0]} ${y}H${typeX.load}`} solar />
      {nodes.some((node) => node.symbol === "grid") && <Wire d={`M${typeX.load} ${y}H${typeX.grid}`} />}
      {nodes.map((node, i) => (
        <Glyph key={node.symbol} name={node.symbol} x={xs[i]} y={y} />
      ))}
    </>
  );
}

/* ---------- Versiones publicadas ---------- */

/** Esquema sin texto para la portada (decorativo). */
export function ChapterCover({ name, className }: { name: DiagramName; className?: string }) {
  return (
    <svg viewBox="0 0 640 300" aria-hidden className={className}>
      {name === "sistema" && (
        <>
          <Wire d="M80 90H240" solar />
          <Wire d="M240 90H560M400 90V210H240" />
          <Glyph name="panel" x={80} y={90} />
          <Glyph name="inverter" x={240} y={90} />
          <Glyph name="board" x={400} y={90} />
          <Glyph name="load" x={560} y={90} />
          <Glyph name="meter" x={400} y={210} />
          <Glyph name="grid" x={240} y={210} />
        </>
      )}
      {name === "dia-solar" && <DayCurves />}
      {name === "tipos" && (
        <g transform="translate(25 0)">
          {systemTypes.map((type, i) => (
            <TypeRow key={type.name} nodes={type.nodes} y={60 + i * 90} />
          ))}
        </g>
      )}
    </svg>
  );
}

function SystemDiagram({ label }: { label: string }) {
  return (
    <svg viewBox="0 30 640 475" role="img" aria-label={label} className="mx-auto w-full max-w-xl">
      <Wire d="M130 70H510" solar />
      <Wire d="M510 70V430M510 250H130V430" />
      <Label x={320} y={52} muted>
        Corriente continua
      </Label>
      <text x={494} y={176} textAnchor="end" className="fill-white/65 font-sans text-[27px] sm:text-[21px]">
        Corriente alterna
      </text>
      <Glyph name="panel" x={130} y={70} />
      <Glyph name="inverter" x={510} y={70} />
      <Glyph name="meter" x={130} y={250} />
      <Glyph name="board" x={510} y={250} />
      <Glyph name="grid" x={130} y={430} />
      <Glyph name="load" x={510} y={430} />
      <Label x={130} y={128}>
        Paneles
      </Label>
      <text x={494} y={128} textAnchor="end" className="fill-white font-sans text-[28px] sm:text-[24px] font-semibold">
        Inversor
      </text>
      <text x={172} y={234} className="fill-white font-sans text-[28px] sm:text-[24px] font-semibold">
        Medidor
      </text>
      <text x={468} y={234} textAnchor="end" className="fill-white font-sans text-[28px] sm:text-[24px] font-semibold">
        Tablero
      </text>
      <Label x={130} y={492}>
        Red eléctrica
      </Label>
      <Label x={510} y={492}>
        Sus equipos
      </Label>
    </svg>
  );
}

function DayDiagram({ label }: { label: string }) {
  return (
    <>
      <svg viewBox="0 0 640 320" role="img" aria-label={label} className="w-full">
        <DayCurves />
        <Label x={dayX(6)} y={304} muted>
          6 a. m.
        </Label>
        <Label x={dayX(12)} y={304} muted>
          12 m.
        </Label>
        <Label x={dayX(18)} y={304} muted>
          6 p. m.
        </Label>
      </svg>
      <ul className="mt-5 grid gap-x-6 gap-y-2.5 text-sm text-white/85 sm:grid-cols-2">
        <li className="flex items-center gap-3">
          <span aria-hidden className="h-3 w-6 shrink-0 bg-sun-500" />
          Energía solar que usa al instante
        </li>
        <li className="flex items-center gap-3">
          <svg aria-hidden viewBox="0 0 24 12" className="h-3 w-6 shrink-0">
            <rect width={24} height={12} fill="url(#academia-excedente)" />
          </svg>
          Excedente que va a la red
        </li>
        <li className="flex items-center gap-3">
          <span aria-hidden className="h-3 w-6 shrink-0 bg-[#6aa0ff]/45" />
          Energía que toma de la red
        </li>
        <li className="flex items-center gap-3">
          <span aria-hidden className="w-6 shrink-0 border-t-[3px] border-dashed border-white" />
          Consumo total
        </li>
      </ul>
      <p className="mt-4 text-sm text-white/60">
        Curvas ilustrativas de un día soleado en un sistema sin baterías; no son datos medidos.
      </p>
    </>
  );
}

function TypesDiagram({ label }: { label: string }) {
  return (
    <div role="img" aria-label={label} className="flex flex-col divide-y divide-white/10">
      {systemTypes.map((type) => (
        <div key={type.name} className="py-5 first:pt-0 last:pb-0">
          <p className="font-heading font-bold text-white">{type.name}</p>
          <svg viewBox="0 0 590 116" aria-hidden className="mt-3 w-full max-w-xl">
            <TypeRow nodes={type.nodes} y={34} />
            {type.nodes.map((node) => (
              <Label key={node.symbol} x={typeX[node.symbol] ?? 0} y={94} muted>
                {node.label}
              </Label>
            ))}
          </svg>
        </div>
      ))}
      <p className="pt-5 text-sm text-white/60">
        Esquema simplificado: no muestra el inversor, el tablero, las protecciones ni el medidor.
      </p>
    </div>
  );
}

const diagrams = { sistema: SystemDiagram, "dia-solar": DayDiagram, tipos: TypesDiagram };

/** Diagrama con rótulos para el texto del capítulo. */
export function Diagram({ name, label }: { name: DiagramName; label: string }) {
  const Content = diagrams[name];
  return (
    <figure className="my-10 rounded-md border border-white/10 bg-navy-950 p-5 sm:p-8">
      <Content label={label} />
    </figure>
  );
}
