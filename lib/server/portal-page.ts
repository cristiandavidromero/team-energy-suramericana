import "server-only";

import { notFound } from "next/navigation";

import { getClientProject, listClientProjects } from "./client-portal";
import { undefinedIfMissing } from "./errors";
import { requirePortalPage } from "./session";

/** Datos de una página de un proyecto. Responde igual si es de otro cliente, está oculto o no existe. */
export async function loadPortalProject(projectId: string) {
  const access = await requirePortalPage();
  const [view, projects] = await Promise.all([
    getClientProject(access, projectId).catch(undefinedIfMissing),
    listClientProjects(access),
  ]);
  if (!view) notFound();
  return { view, several: projects.length > 1 };
}
