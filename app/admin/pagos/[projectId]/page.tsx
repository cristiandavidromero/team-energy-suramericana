import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { FormBox, PageHeader, Panel } from "@/components/admin/page-parts";
import { BackLink } from "@/components/cms/back-link";
import { EntryList } from "@/components/payments/entry-list";
import { NewPaymentEntry, ReverseEntry, ShowPayments } from "@/components/payments/payment-controls";
import { PaymentSummary } from "@/components/payments/payment-summary";
import { todayInBogota } from "@/lib/portal/format-day";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getPaymentLedger } from "@/lib/server/payments";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Pagos del proyecto" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ProjectPaymentsPage({ params }: PageProps<"/admin/pagos/[projectId]">) {
  const access = await requirePage("pagos.gestionar");
  const { projectId } = await params;
  const ledger = await getPaymentLedger(access, projectId).catch(undefinedIfMissing);
  if (!ledger) notFound();

  const status = !ledger.visible
    ? "Los pagos están ocultos para el cliente."
    : ledger.viewers.length === 0
      ? "Los pagos están visibles, pero la empresa todavía no autorizó a nadie para verlos."
      : !ledger.projectVisible
        ? "Los pagos están visibles, pero el proyecto sigue oculto."
        : `Pueden ver los pagos: ${ledger.viewers.join(", ")}.`;

  return (
    <>
      <PageHeader title={ledger.name}>
        <BackLink href="/admin/pagos">Volver a pagos</BackLink>
        <p className="mt-2 font-medium break-words text-sun-300">{ledger.organization}</p>
      </PageHeader>

      <section aria-label="Lo que ve el cliente" className="mt-8 max-w-3xl rounded-lg border border-border bg-card p-5 sm:p-7">
        <p aria-live="polite" className="border-l-2 border-sun-500 pl-4 text-lead">
          {status}
        </p>
        <p className="mt-4 text-muted-foreground">
          Un administrador decide, en Clientes, qué personas de la empresa pueden ver los pagos.
        </p>
        <div className="mt-6">
          <ShowPayments projectId={ledger.id} visible={ledger.visible} />
        </div>
      </section>

      <Panel id="resumen" title="Resumen">
        <div className="mt-6">
          <PaymentSummary totals={ledger.totals} />
        </div>
      </Panel>

      <Panel id="movimientos" title="Movimientos">
        <EntryList
          entries={ledger.entries}
          actions={(entry) =>
            !entry.reversesId && !entry.reversed ? <ReverseEntry projectId={ledger.id} entry={entry} /> : null
          }
        />
      </Panel>

      <Panel id="nuevo" title="Registrar un movimiento">
        <FormBox className="max-w-3xl">
          <NewPaymentEntry projectId={ledger.id} today={todayInBogota()} />
        </FormBox>
      </Panel>
    </>
  );
}
