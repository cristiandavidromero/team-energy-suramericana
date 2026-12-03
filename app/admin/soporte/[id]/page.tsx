import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DetailList, FormBox, PageHeader, Panel } from "@/components/admin/page-parts";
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
      <PageHeader title={item.title}>
        <BackLink href="/admin/soporte">Volver a soporte</BackLink>
        <p className="mt-2 font-medium break-words text-sun-300">
          Caso N.º {item.number}. {caseStatusStaffLabel[item.status]}
        </p>
      </PageHeader>
      <DetailList
        items={[
          { label: "Cliente", value: `${item.organization}, ${item.project}` },
          { label: "Lo creó", value: `${item.creator} (${item.creatorEmail}), ${formatMoment(item.createdAt)}` },
          { label: "Tema", value: caseCategoryLabel[item.category] },
        ]}
      />

      <Panel id="gestion" title="Estado y asignación">
        <FormBox className="max-w-3xl">
          <CaseControls
            caseId={item.id}
            version={item.version}
            status={item.status}
            priority={item.priority}
            assigneeId={item.assigneeId}
            staff={item.staff}
            userId={access.userId}
          />
        </FormBox>
      </Panel>

      <Panel id="historial" title="Historial" className="max-w-3xl">
        <div className="mt-6">
          <CaseTimeline events={item.events} staff />
        </div>
      </Panel>

      <Panel id="responder" title="Responder">
        <FormBox className="max-w-3xl">
          <StaffReply caseId={item.id} closed={item.status === "cerrado"} />
        </FormBox>
      </Panel>
    </>
  );
}
