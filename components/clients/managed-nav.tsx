import Link from "next/link";

import { BackLink } from "@/components/cms/back-link";
import { recordKinds } from "@/lib/portal/kinds";
import { kindSlug, managedPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";

const sections = [
  { slug: undefined, label: "Datos" },
  { slug: "cronograma", label: "Cronograma" },
  ...recordKinds.map((kind) => ({ slug: kindSlug[kind], label: recordTypes[kind].plural })),
  { slug: "generacion", label: "Generación" },
  { slug: "vista-previa", label: "Vista previa" },
];

type ManagedHeaderProps = {
  project: { id: string; name: string };
  title: string;
  /** Sección actual. Sin ella, los datos del proyecto. */
  section?: string;
};

/** Título y secciones de un proyecto, para su gestor. */
export function ManagedHeader({ project, title, section }: ManagedHeaderProps) {
  return (
    <>
      <BackLink href={managedPath()}>Volver a proyectos de clientes</BackLink>
      <p className="mt-2 font-medium break-words text-sun-300">{project.name}</p>
      <h1 className="text-headline break-words">{title}</h1>
      <nav aria-label="Secciones del proyecto" className="mt-8 border-y border-border">
        <ul className="-mx-3 flex flex-wrap">
          {sections.map(({ slug, label }) => (
            <li key={label}>
              <Link
                href={managedPath(project.id, slug)}
                aria-current={slug === section ? "page" : undefined}
                className="flex min-h-11 items-center px-3 text-muted-foreground transition-colors hover:text-foreground aria-[current]:font-medium aria-[current]:text-sun-500"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
