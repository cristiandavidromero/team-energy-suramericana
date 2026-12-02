import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EntryList } from "@/components/payments/entry-list";
import { PaymentSummary } from "@/components/payments/payment-summary";
import { ModuleTitle, PortalFrame } from "@/components/portal/portal-frame";
import { formatMoment } from "@/lib/format-moment";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getClientPayments } from "@/lib/server/payments";
import { loadPortalProject } from "@/lib/server/portal-page";
import { requirePortalPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Pagos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PortalPaymentsPage({ params }: PageProps<"/mi-team-energy/[projectId]/pagos">) {
  const { projectId } = await params;
  const access = await requirePortalPage();
  const [frame, payments] = await Promise.all([
    loadPortalProject(projectId),
    getClientPayments(access, projectId).catch(undefinedIfMissing),
  ]);
  if (!payments) notFound();

  return (
    <PortalFrame {...frame.nav} section="pagos">
      <ModuleTitle
        project={frame.view}
        title="Pagos"
        note="Información de referencia, tomada de la contabilidad de Team Energy. No es un estado de cuenta oficial: si lo necesita, solicítelo a Team Energy. El portal no recibe pagos."
      />
      <PaymentSummary totals={payments.totals} />
      {payments.updatedAt && (
        <p className="mt-4 text-sm text-muted-foreground">Último registro: {formatMoment(payments.updatedAt)}</p>
      )}
      <section aria-labelledby="movimientos" className="mt-14 max-w-4xl">
        <h2 id="movimientos" className="mb-6 text-title">
          Movimientos
        </h2>
        <EntryList entries={payments.entries} />
      </section>
    </PortalFrame>
  );
}
