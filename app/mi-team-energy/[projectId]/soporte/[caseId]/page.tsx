import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ModuleTitle, PortalFrame } from "@/components/portal/portal-frame";
import { CaseTimeline } from "@/components/support/case-timeline";
import { ClientReply } from "@/components/support/support-forms";
import { portalPath } from "@/lib/portal/paths";
import { caseCategoryLabel, caseStatusLabel } from "@/lib/portal/support";
import { undefinedIfMissing } from "@/lib/server/errors";
import { loadPortalProject } from "@/lib/server/portal-page";
import { requirePortalPage } from "@/lib/server/session";
import { getClientCase } from "@/lib/server/support";

export const metadata: Metadata = { title: "Caso de soporte" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

type Props = PageProps<"/mi-team-energy/[projectId]/soporte/[caseId]">;

export default async function PortalCasePage({ params }: Props) {
  const { projectId, caseId } = await params;
  const access = await requirePortalPage();
  const [frame, item] = await Promise.all([
    loadPortalProject(projectId),
    getClientCase(access, projectId, caseId).catch(undefinedIfMissing),
  ]);
  if (!item) notFound();

  return (
    <PortalFrame {...frame.nav} section="soporte">
      <Link href={portalPath(frame.view.id, "soporte")} className="mb-6 inline-flex min-h-11 items-center underline underline-offset-4 hover:text-sun-300">
        Volver a soporte
      </Link>
      <ModuleTitle project={frame.view} title={`Caso N.º ${item.number}`} />
      <dl className="mb-10 grid max-w-3xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Título</dt>
        <dd className="font-medium break-words">{item.title}</dd>
        <dt className="text-muted-foreground">Tema</dt>
        <dd>{caseCategoryLabel[item.category]}</dd>
        <dt className="text-muted-foreground">Estado</dt>
        <dd>{caseStatusLabel[item.status]}</dd>
      </dl>
      <section aria-labelledby="historial" className="max-w-3xl">
        <h2 id="historial" className="mb-6 text-title">
          Historial
        </h2>
        <CaseTimeline events={item.events} />
      </section>
      <section aria-labelledby="responder" className="mt-14">
        <h2 id="responder" className="mb-6 text-title">
          Responder
        </h2>
        {item.status === "cerrado" ? (
          <p className="max-w-2xl text-muted-foreground">Este caso está cerrado. Si necesita ayuda, cree un caso nuevo.</p>
        ) : (
          <ClientReply projectId={frame.view.id} caseId={item.id} />
        )}
      </section>
    </PortalFrame>
  );
}
