import "server-only";

import { notFound } from "next/navigation";

import { getClientProject, listClientProjects } from "./client-portal";
import { undefinedIfMissing } from "./errors";
import { canClientSeePayments } from "./payments";
import { requirePortalPage } from "./session";

/** Datos de una página de un proyecto. Responde igual si es de otro cliente, está oculto o no existe. */
export async function loadPortalProject(projectId: string) {
  const access = await requirePortalPage();
  const [view, projects, payments] = await Promise.all([
    getClientProject(access, projectId).catch(undefinedIfMissing),
    listClientProjects(access),
    canClientSeePayments(access, projectId).catch(() => false),
  ]);
  if (!view) notFound();
  const several = projects.length > 1;
  return { view, several, payments, nav: { project: { id: view.id, name: view.name }, several, payments } };
}
