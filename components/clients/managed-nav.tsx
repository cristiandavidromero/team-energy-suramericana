import Link from "next/link";

import { PageHeader, Tabs, tabClass } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { recordKinds } from "@/lib/portal/kinds";
import { kindSlug, managedPath } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { getCurrentAccess } from "@/lib/server/session";

const sections = [
  { slug: undefined, label: "Datos" },
  { slug: "cronograma", label: "Cronograma" },
  { slug: "bitacora", label: "Bitácora" },
  ...recordKinds.map((kind) => ({ slug: kindSlug[kind], label: recordTypes[kind].plural })),
  { slug: "generacion", label: "Generación" },
  { slug: "vista-previa", label: "Vista previa" },
];

type ManagedHeaderProps = {
  project: { id: string; name: string };
  title: string;
  /** Sección actual. Sin ella, los datos del proyecto. */
  section?: string;
  /** Acción principal de la sección, a la derecha del título. */
  action?: React.ReactNode;
};

/** Título y secciones de un proyecto, para su gestor. */
export async function ManagedHeader({ project, title, section, action }: ManagedHeaderProps) {
  // La pestaña de acceso es solo para quien administra los clientes.
  const canManageAccess = (await getCurrentAccess())?.permissions.has("clientes.gestionar") ?? false;
  const tabs = canManageAccess ? [...sections, { slug: "acceso", label: "Acceso del cliente" }] : sections;
  return (
    <>
      <PageHeader title={title} action={action}>
        <BackLink href={managedPath()}>Volver a proyectos de clientes</BackLink>
        <p className="mt-2 font-medium break-words text-sun-300">{project.name}</p>
      </PageHeader>
      <Tabs label="Secciones del proyecto">
        {tabs.map(({ slug, label }) => (
          <li key={label} className="shrink-0">
            <Link
              href={managedPath(project.id, slug)}
              aria-current={slug === section ? "page" : undefined}
              className={tabClass}
            >
              {label}
            </Link>
          </li>
        ))}
      </Tabs>
    </>
  );
}
