import type { Metadata } from "next";

import { PortalFrame } from "@/components/portal/portal-frame";
import { ProjectHome } from "@/components/portal/project-home";
import { portalPath } from "@/lib/portal/paths";
import { loadPortalProject } from "@/lib/server/portal-page";

// Sin el nombre del proyecto: el título queda en el historial del navegador.
export const metadata: Metadata = { title: "Mi proyecto" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PortalProjectPage({ params }: PageProps<"/mi-team-energy/[projectId]">) {
  const { projectId } = await params;
  const { view, nav } = await loadPortalProject(projectId);

  return (
    <PortalFrame {...nav}>
      <ProjectHome view={view} hrefFor={(section) => portalPath(view.id, section)} support payments={nav.payments} generation={nav.generation} />
    </PortalFrame>
  );
}
