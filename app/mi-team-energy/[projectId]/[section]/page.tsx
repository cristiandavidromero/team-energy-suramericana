import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModuleTitle, PortalFrame } from "@/components/portal/portal-frame";
import { kindNote, Records } from "@/components/portal/records";
import { Schedule } from "@/components/portal/schedule";
import { kindFromSlug } from "@/lib/portal/paths";
import { recordTypes } from "@/lib/portal/record-types";
import { loadPortalProject } from "@/lib/server/portal-page";

type Props = PageProps<"/mi-team-energy/[projectId]/[section]">;

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const kind = kindFromSlug((await params).section);
  return { title: kind ? recordTypes[kind].plural : "Cronograma" };
}

export default async function PortalModulePage({ params }: Props) {
  const { projectId, section } = await params;
  const { view, nav } = await loadPortalProject(projectId);
  const kind = kindFromSlug(section);
  if (!kind && section !== "cronograma") notFound();

  return (
    <PortalFrame {...nav} section={section}>
      {kind ? (
        <>
          <ModuleTitle project={view} title={recordTypes[kind].plural} note={kindNote[kind]} />
          <Records kind={kind} records={view.records} today={view.today} />
        </>
      ) : (
        <>
          <ModuleTitle project={view} title="Cronograma" />
          <Schedule stages={view.stages} progress={view.progress} today={view.today} />
        </>
      )}
    </PortalFrame>
  );
}
