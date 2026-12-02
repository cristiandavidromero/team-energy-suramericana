import type { Metadata } from "next";

import { GenerationView } from "@/components/monitoring/generation-view";
import { ModuleTitle, PortalFrame } from "@/components/portal/portal-frame";
import { getClientGeneration } from "@/lib/server/monitoring";
import { loadPortalProject } from "@/lib/server/portal-page";
import { requirePortalPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Mi generación" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PortalGenerationPage({ params }: PageProps<"/mi-team-energy/[projectId]/generacion">) {
  const { projectId } = await params;
  const access = await requirePortalPage();
  const frame = await loadPortalProject(projectId);
  const sources = await getClientGeneration(access, frame.view.id);

  return (
    <PortalFrame {...frame.nav} section="generacion">
      <ModuleTitle
        project={frame.view}
        title="Mi generación"
        note="Energía producida cada día, según la plataforma del fabricante. Si falta un día, aparece como «Sin datos»."
      />
      <GenerationView sources={sources} />
    </PortalFrame>
  );
}
