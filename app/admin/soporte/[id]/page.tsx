import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/cms/back-link";
import { CaseTimeline } from "@/components/support/case-timeline";
import { CaseControls, StaffReply } from "@/components/support/support-forms";
import { formatMoment } from "@/lib/format-moment";
import { caseCategoryLabel, caseStatusStaffLabel } from "@/lib/portal/support";
import { undefinedIfMissing } from "@/lib/server/errors";
import { requirePage } from "@/lib/server/session";
import { getCase } from "@/lib/server/support";

export const metadata: Metadata = { title: "Caso de soporte" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function SupportCasePage({ params }: PageProps<"/admin/soporte/[id]">) {
  const access = await requirePage("soporte.atender");
  const { id } = await params;
  const item = await getCase(access, id).catch(undefinedIfMissing);
  if (!item) notFound();

  return (
    <>
      <BackLink href="/admin/soporte">Volver a soporte</BackLink>
      <p className="mt-2 font-medium break-words text-sun-300">
        Caso N.º {item.number}. {caseStatusStaffLabel[item.status]}
      </p>
      <h1 className="text-headline break-words">{item.title}</h1>
      <dl className="mt-8 grid max-w-3xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Cliente</dt>
        <dd className="break-words">
          {item.organization}, {item.project}
        </dd>
        <dt className="text-muted-foreground">Lo creó</dt>
        <dd className="break-words">
          {item.creator} ({item.creatorEmail}), {formatMoment(item.createdAt)}
        </dd>
        <dt className="text-muted-foreground">Tema</dt>
        <dd>{caseCategoryLabel[item.category]}</dd>
      </dl>

      <section aria-labelledby="gestion" className="mt-12">
        <h2 id="gestion" className="mb-6 text-title">
          Estado y asignación
        </h2>
        <CaseControls
          caseId={item.id}
          version={item.version}
          status={item.status}
          priority={item.priority}
          assigneeId={item.assigneeId}
          staff={item.staff}
          userId={access.userId}
        />
      </section>

      <section aria-labelledby="historial" className="mt-14 max-w-3xl">
        <h2 id="historial" className="mb-6 text-title">
          Historial
        </h2>
        <CaseTimeline events={item.events} staff />
      </section>

      <section aria-labelledby="responder" className="mt-14">
        <h2 id="responder" className="mb-6 text-title">
          Responder
        </h2>
        <StaffReply caseId={item.id} closed={item.status === "cerrado"} />
      </section>
    </>
  );
}
