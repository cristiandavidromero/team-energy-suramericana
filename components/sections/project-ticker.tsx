import Link from "next/link";

import { formatPower, statusLabel } from "@/lib/projects";
import { getProjects } from "@/lib/server/public-projects";
import { cn } from "@/lib/utils";

const dot: Record<string, string> = {
  culminado: "bg-[#3ccf7a]",
  "en-tramites": "bg-sun-500",
  "en-desarrollo": "bg-[#6aa0ff]",
};

/**
 * Cinta de proyectos en movimiento continuo (estilo tablero de planta).
 * Se pausa al pasar el mouse o con foco; sin movimiento con reduced motion.
 */
export async function ProjectTicker({ className }: { className?: string }) {
  const items = (await getProjects()).map((p) => {
    const power = formatPower(p);
    return { ...p, power: `${power.value} ${power.unit}` };
  });

  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((p) => (
        <li key={p.slug} className="flex items-center">
          <Link
            href={`/proyectos/${p.slug}`}
            tabIndex={hidden ? -1 : undefined}
            className="group/item flex items-center gap-3 px-7 py-4 whitespace-nowrap transition-colors hover:text-sun-300"
          >
            <span aria-hidden className={cn("size-1.5 rounded-full", dot[p.status])} />
            <span translate="no" className="font-heading text-[0.9375rem] font-bold tracking-tight">
              {p.name}
            </span>
            <span className="font-mono text-sm text-sun-500" data-numeric>
              {p.power}
            </span>
            <span className="text-sm text-white/50">{statusLabel[p.status]}</span>
          </Link>
          <span aria-hidden className="h-4 w-px bg-white/15" />
        </li>
      ))}
    </ul>
  );

  return (
    <nav
      aria-label="Proyectos del portafolio"
      className={cn(
        "group/ticker relative overflow-hidden border-t border-white/10 bg-navy-950/70 text-white backdrop-blur-md",
        "[mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]",
        className,
      )}
    >
      <div className="flex w-max animate-marquee [--marquee-duration:70s] group-hover/ticker:[animation-play-state:paused] group-focus-within/ticker:[animation-play-state:paused] motion-reduce:w-auto motion-reduce:overflow-x-auto">
        {row(false)}
        {row(true)}
      </div>
    </nav>
  );
}
