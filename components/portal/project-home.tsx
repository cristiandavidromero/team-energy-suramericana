import Link from "next/link";
import type { Route } from "next";
import { ChevronRightIcon } from "lucide-react";

import type { RecordKind } from "@/lib/portal/kinds";
import { kindSlug } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import type { ClientView } from "@/lib/server/private-projects";
import { cn } from "@/lib/utils";

import { PrivatePlate } from "./private-plate";
import { ProjectProgress, StageLine } from "./stage-line";

const nouns: Record<RecordKind, [one: string, many: string]> = {
  documento: ["documento", "documentos"],
  tramite: ["avance", "avances"],
  certificacion: ["certificación", "certificaciones"],
  equipo: ["equipo", "equipos"],
  garantia: ["garantía", "garantías"],
  foto: ["foto", "fotos"],
  mantenimiento: ["visita", "visitas"],
};

type ProjectHomeProps = {
  view: ClientView;
  /** Dirección de cada módulo: una página en el portal y una sección en la vista previa. */
  hrefFor: (section: string) => string;
  headingLevel?: "h1" | "h2";
  /** Módulos que no muestra la vista previa del gestor. */
  support?: boolean;
  payments?: boolean;
  generation?: boolean;
};

/** Pantalla principal del proyecto. Solo muestra datos que el gestor marcó como visibles. */
export function ProjectHome({ view, hrefFor, headingLevel, support = false, payments = false, generation = false }: ProjectHomeProps) {
  const { name, info, stages, progress, records, today } = view;
  const hasSchedule = stages.length > 0;

  const summary = (kind: RecordKind) => {
    const total = records.filter((record) => record.kind === kind).length;
    return total === 0 ? "Nada por ahora" : `${total} ${nouns[kind][total === 1 ? 0 : 1]}`;
  };
  const moduleLink = (kind: RecordKind) => ({
    href: hrefFor(kindSlug[kind]),
    label: kind === "foto" ? "Fotos" : recordTypes[kind].plural,
    detail: summary(kind),
  });
  const schedule = {
    href: hrefFor("cronograma"),
    label: "Cronograma",
    detail: hasSchedule ? (stages.length === 1 ? "1 actividad" : `${stages.length} actividades`) : "Nada por ahora",
  };

  return (
    <>
      <div className={cn("grid gap-10", hasSchedule && "xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] xl:gap-14")}>
        <PrivatePlate name={name} info={info} headingLevel={headingLevel} />
        {hasSchedule && (
          <section aria-label="Avance y etapas">
            {progress !== undefined && <ProjectProgress progress={progress} />}
            <div className="mt-8">
              <StageLine stages={stages} today={today} />
            </div>
          </section>
        )}
      </div>

      <nav aria-label="Accesos directos" className="mt-14">
        <ul className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">
          {[
            moduleLink("documento"),
            schedule,
            ...(generation ? [{ href: hrefFor("generacion"), label: "Generación", detail: "Energía producida cada día" }] : []),
            moduleLink("foto"),
            moduleLink("garantia"),
          ].map((item) => (
            <ModuleLink key={item.label} {...item} main />
          ))}
          {support && (
            <ModuleLink
              href={hrefFor("soporte")}
              label="Soporte"
              detail="¿Necesita ayuda? Cree un caso y siga su respuesta aquí."
              main
              // Ocupa todo el ancho solo si quedaría sola en su fila.
              wide={!generation}
            />
          )}
        </ul>
        <ul className="mt-6 grid gap-x-10 lg:grid-cols-3">
          {[
            moduleLink("tramite"),
            moduleLink("certificacion"),
            moduleLink("equipo"),
            moduleLink("mantenimiento"),
            ...(payments ? [{ href: hrefFor("pagos"), label: "Pagos", detail: "Valor acordado, pagos y saldo" }] : []),
          ].map((item) => (
            <ModuleLink key={item.label} {...item} />
          ))}
        </ul>
      </nav>

      {info.resumen && (
        <section aria-labelledby="descripcion" className="mt-16">
          <h2 id="descripcion" className="text-title">
            Su proyecto
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed whitespace-pre-line">{info.resumen}</p>
        </section>
      )}
      {info.caracteristicas.length > 0 && (
        <section aria-labelledby="caracteristicas" className="mt-16">
          <h2 id="caracteristicas" className="text-title">
            Características técnicas
          </h2>
          <dl className="mt-6 max-w-3xl divide-y divide-border border-y border-border">
            {info.caracteristicas.map(({ dato, valor }, index) => (
              <div key={index} className="grid gap-1 py-4 sm:grid-cols-2 sm:gap-6">
                <dt className="text-muted-foreground">{dato}</dt>
                <dd className="font-mono break-words">{valor}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </>
  );
}

type ModuleLinkProps = { href: string; label: string; detail: string; main?: boolean; wide?: boolean };

function ModuleLink({ href, label, detail, main = false, wide = false }: ModuleLinkProps) {
  return (
    <li className={cn(main ? "bg-card" : "border-b border-border", wide && "sm:col-span-2")}>
      <Link
        href={href as Route}
        className={cn(
          "group flex items-center justify-between gap-4 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset",
          main ? "min-h-28 p-6 hover:bg-white/5 sm:p-8" : "min-h-16 py-3 hover:text-sun-300",
        )}
      >
        <span className="min-w-0">
          <span className={cn("block", main ? "text-title" : "font-medium")}>{label}</span>
          <span className="mt-1 block text-sm text-muted-foreground">{detail}</span>
        </span>
        <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-sun-500" />
      </Link>
    </li>
  );
}
