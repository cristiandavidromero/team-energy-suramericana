import Link from "next/link";
import { redirect } from "next/navigation";

import { portalPath } from "@/lib/portal/paths";
import { listClientProjects } from "@/lib/server/client-portal";
import { requirePortalPage } from "@/lib/server/session";

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PortalPage() {
  const access = await requirePortalPage();
  const projects = await listClientProjects(access);
  if (projects.length === 1) redirect(portalPath(projects[0].id));

  return (
    <>
      <h1 className="text-headline">Hola, {access.name}</h1>
      {projects.length > 0 ? (
        <>
          <p className="mt-5 max-w-2xl text-lead text-muted-foreground">Elija un proyecto para ver su información.</p>
          <ul className="mt-12 max-w-4xl divide-y divide-border border-y border-border">
            {projects.map((project) => (
              <li key={project.id} className="py-5">
                <Link
                  href={portalPath(project.id)}
                  className="inline-flex min-h-11 items-center text-title break-words underline underline-offset-4 hover:text-sun-300"
                >
                  {project.name}
                </Link>
                <p className="text-sm text-muted-foreground">{project.organization}</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
          Todavía no hay proyectos para mostrar. Si esperaba ver uno, escríbale a su contacto de Team Energy.
        </p>
      )}
    </>
  );
}
