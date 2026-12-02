import Link from "next/link";

import { recordKinds } from "@/lib/portal/kinds";
import { kindSlug, portalPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";

const sections = (payments: boolean, generation: boolean) => [
  { slug: undefined, label: "Mi proyecto" },
  ...(generation ? [{ slug: "generacion", label: "Mi generación" }] : []),
  { slug: "cronograma", label: "Cronograma" },
  ...recordKinds.map((kind) => ({ slug: kindSlug[kind], label: recordTypes[kind].plural })),
  ...(payments ? [{ slug: "pagos", label: "Pagos" }] : []),
  { slug: "soporte", label: "Soporte" },
];

const linkClass = "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-sun-300";

type PortalFrameProps = {
  project: { id: string; name: string };
  /** Módulo actual. Sin él, la pantalla principal. */
  section?: string;
  /** Tiene otros proyectos para elegir. */
  several: boolean;
  /** La persona puede ver los pagos. */
  payments: boolean;
  /** Hay generación visible. */
  generation: boolean;
  children: React.ReactNode;
};

/** Menú de un proyecto. En celular, la pantalla principal ya enlaza todos los módulos. */
export function PortalFrame({ project, section, several, payments, generation, children }: PortalFrameProps) {
  return (
    <div className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-14">
      <div>
        {several && (
          <Link href={portalPath()} className={`${linkClass} mb-4`}>
            Todos mis proyectos
          </Link>
        )}
        {section && (
          <p className="mb-6 lg:hidden">
            <Link href={portalPath(project.id)} className={linkClass}>
              Volver a mi proyecto
            </Link>
          </p>
        )}
        <nav aria-label="Módulos del proyecto" className="hidden lg:sticky lg:top-8 lg:block">
          <ul className="border-l border-border">
            {sections(payments, generation).map(({ slug, label }) => (
              <li key={label}>
                <Link
                  href={portalPath(project.id, slug)}
                  aria-current={slug === section ? "page" : undefined}
                  className="-ml-px flex min-h-11 items-center border-l-2 border-transparent pl-5 text-muted-foreground transition-colors hover:text-foreground aria-[current]:border-sun-500 aria-[current]:font-medium aria-[current]:text-foreground"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Título de un módulo, con el nombre del proyecto. */
export function ModuleTitle({ project, title, note }: { project: { name: string }; title: string; note?: string }) {
  return (
    <div className="mb-10">
      <p className="font-medium break-words text-sun-300">{project.name}</p>
      <h1 className="text-headline">{title}</h1>
      {note && <p className="mt-4 max-w-2xl text-muted-foreground">{note}</p>}
    </div>
  );
}
