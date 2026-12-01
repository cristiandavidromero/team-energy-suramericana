import Image from "next/image";
import Link from "next/link";

import { formatPower, formatPowerMw, kindLabel, statusLabel, type Project } from "@/content/projects";
import { cn } from "@/lib/utils";

const statusDot: Record<Project["status"], string> = {
  culminado: "bg-[#3ccf7a] shadow-[0_0_10px_#3ccf7a]",
  "en-tramites": "bg-sun-500 shadow-[0_0_10px_var(--color-sun-500)]",
  "en-desarrollo": "bg-[#6aa0ff] shadow-[0_0_10px_#6aa0ff]",
};

type ProjectPlateProps = {
  project: Project;
  /** `lg`: placa ancha (potencia a la izquierda, datos a la derecha en desktop). */
  size?: "default" | "lg";
  className?: string;
  headingLevel?: "h2" | "h3" | "h4";
  /** Enlaza toda la placa a la ficha del proyecto. */
  linked?: boolean;
  /** Foto de portada (si el proyecto tiene material). */
  cover?: { src: string; alt: string; blurDataURL: string };
};

/**
 * Placa de características de un proyecto, inspirada en las placas
 * técnicas de inversores y paneles: nombre, potencia, estado y alcance.
 */
export function ProjectPlate({
  project,
  size = "default",
  className,
  headingLevel: Heading = "h3",
  linked = false,
  cover,
}: ProjectPlateProps) {
  const power = formatPower(project);
  const mw = formatPowerMw(project.powerKw);
  const kind = project.kinds.at(0);

  return (
    <article
      className={cn(
        "group/plate relative isolate flex flex-col overflow-hidden rounded-md border border-white/15 bg-navy-950 text-white",
        linked &&
          "transition-[border-color,box-shadow] duration-200 focus-within:border-sun-500 hover:border-sun-500/70 hover:shadow-[0_18px_40px_-20px_rgb(7_21_53/0.6)]",
        "before:pointer-events-none before:absolute before:inset-1.5 before:rounded-[3px] before:border before:border-white/[0.06]",
        className,
      )}
    >
      <Rivets />

      {cover && (
        <div
          className={cn(
            "relative -z-10 h-44 overflow-hidden sm:h-52",
            size === "lg" && "lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[55%]",
          )}
        >
          <Image
            src={cover.src}
            alt={cover.alt}
            fill
            placeholder="blur"
            blurDataURL={cover.blurDataURL}
            sizes={size === "lg" ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1280px) 30vw, (min-width: 768px) 50vw, 100vw"}
            className="object-cover transition-transform duration-700 ease-out-quart group-hover/plate:scale-[1.05]"
          />
          <div
            aria-hidden
            className={cn(
              "absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/20 to-transparent",
              size === "lg" && "lg:bg-gradient-to-r lg:from-navy-950 lg:via-navy-950/60 lg:to-navy-950/10",
            )}
          />
        </div>
      )}

      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-white/10 px-6 pt-6 pb-4">
        <Heading translate="no" className="text-title text-white">
          {linked ? (
            <Link
              href={`/proyectos/${project.slug}`}
              className="outline-none after:absolute after:inset-0 after:rounded-md"
            >
              {project.name}
            </Link>
          ) : (
            project.name
          )}
        </Heading>
        {kind && <p className="text-sm text-white/55">{kindLabel[kind]}</p>}
      </header>

      <div
        className={cn(
          "flex flex-1 flex-col px-6 pt-6 pb-6",
          size === "lg" && "lg:grid lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-end lg:gap-12",
        )}
      >
        <div>
        <p className="flex items-baseline gap-2">
          <span
            data-numeric
            className={cn(
              "font-heading leading-none font-extrabold tracking-[-0.03em] text-sun-500 [font-stretch:115%]",
              size === "lg" ? "text-[clamp(3.5rem,2rem+6vw,7rem)]" : "text-[clamp(2.75rem,2rem+2.5vw,4rem)]",
            )}
          >
            {power.value}
          </span>
          <span className="font-mono text-lg text-white/70">{power.unit}</span>
        </p>
        {mw && <p className="mt-1 font-mono text-sm text-white/50">{mw}</p>}
        </div>

        <dl className={cn("mt-auto grid gap-4 pt-8 text-sm", size === "lg" && "lg:pt-0")}>
          <div className="grid grid-cols-[6.5rem_1fr] items-baseline gap-3 border-t border-white/10 pt-4">
            <dt className="text-white/50">Estado</dt>
            <dd className="flex items-center gap-2 font-medium">
              <span aria-hidden className={cn("size-2 rounded-full", statusDot[project.status])} />
              {statusLabel[project.status]}
            </dd>
          </div>
          <div className="grid grid-cols-[6.5rem_1fr] items-baseline gap-3 border-t border-white/10 pt-4">
            <dt className="text-white/50">Alcance</dt>
            <dd className={cn("leading-relaxed text-white/80", size === "default" && "line-clamp-3")}>
              {project.scope}
            </dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

function Rivets() {
  const base = "absolute size-1.5 rounded-full bg-white/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]";
  return (
    <span aria-hidden>
      <span className={cn(base, "top-3 left-3")} />
      <span className={cn(base, "top-3 right-3")} />
      <span className={cn(base, "bottom-3 left-3")} />
      <span className={cn(base, "right-3 bottom-3")} />
    </span>
  );
}
