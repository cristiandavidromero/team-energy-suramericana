import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/cms/back-link";
import { AdjustmentForm, CommissionSteps } from "@/components/referrals/team-controls";
import { formatMoment } from "@/lib/format-moment";
import { formatDay, todayInBogota } from "@/lib/portal/format-day";
import { formatPesos } from "@/lib/portal/payments";
import { commissionStatusLabel, formatRate, modalityLabel } from "@/lib/referrals/rules";
import { getCommission } from "@/lib/server/commissions";
import { undefinedIfMissing } from "@/lib/server/errors";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Comisión" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function CommissionPage({ params }: PageProps<"/admin/comisiones/[id]">) {
  const access = await requirePage("comisiones.gestionar");
  const { id } = await params;
  const item = await getCommission(access, id).catch(undefinedIfMissing);
  if (!item) notFound();

  const facts: [string, string | undefined][] = [
    ["Estado", commissionStatusLabel[item.status]],
    ["Referidor", item.referrerName],
    ["Modalidad", `${modalityLabel[item.modality]}, ${formatRate(item.rate)}`],
    ["Condiciones", `Versión ${item.termsNumber}${item.termsExample ? " (ficticia)" : ""}`],
    ["Base aprobada", item.baseAmount === null ? undefined : formatPesos(item.baseAmount)],
    ["Comisión", item.amount === null ? undefined : formatPesos(item.amount)],
    ["Ajustes", item.adjustments.length ? formatPesos(item.total - (item.amount ?? 0)) : undefined],
    ["Total", item.adjustments.length ? formatPesos(item.total) : undefined],
    ["La solicitó", item.requestedByName],
    ["La aprobó", item.approvedByName],
    ["Pago programado", item.scheduledOn ? formatDay(item.scheduledOn) : undefined],
    ["Registró el pago", item.paidByName && `${item.paidByName}, ${formatDay(item.paidOn!)}. Comprobante ${item.paymentReference}`],
  ];

  return (
    <>
      <BackLink href="/admin/comisiones">Volver a comisiones</BackLink>
      <p className="mt-2 font-medium text-sun-300">Comisión</p>
      <h1 className="text-headline break-words">{item.lead}</h1>
      {item.termsExample && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          Esta comisión usa condiciones ficticias. Sirve solo para probar el programa.
        </p>
      )}
      {/* Anuncia el estado nuevo después de cada paso. */}
      <dl aria-live="polite" className="mt-8 grid max-w-3xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        {facts
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ))}
      </dl>
      <p className="mt-4 max-w-2xl text-sm text-muted-foreground">
        Comisión = base × porcentaje, redondeada al peso más cercano. Los impuestos y las retenciones los confirma Contabilidad.
      </p>

      <section aria-labelledby="siguiente" className="mt-14">
        <h2 id="siguiente" className="text-title">
          Siguiente paso
        </h2>
        {access.userId === item.referrerId ? (
          <p className="mt-4 text-muted-foreground">Usted es el referidor: no puede gestionar esta comisión.</p>
        ) : item.status === "pagada" ? (
          <>
            <p className="mt-4 text-muted-foreground">
              La comisión está pagada. Las devoluciones y correcciones se registran como ajustes.
            </p>
            <AdjustmentForm id={item.id} />
          </>
        ) : ["no_procede", "anulada"].includes(item.status) ? (
          <p className="mt-4 text-muted-foreground">Esta comisión está cerrada.</p>
        ) : (
          <div className="mt-6">
            <CommissionSteps id={item.id} version={item.version} status={item.status} today={todayInBogota()} />
          </div>
        )}
      </section>

      <section aria-labelledby="historial" className="mt-14 max-w-3xl">
        <h2 id="historial" className="text-title">
          Historial
        </h2>
        <ol className="mt-5 flex flex-col gap-4">
          {item.events.map((event) => (
            <li key={event.id} className="rounded-md border border-border bg-card p-4">
              <p className="text-sm">
                <span className="font-medium">{commissionStatusLabel[event.status]}</span>
                <span className="text-muted-foreground">. {event.author}, {formatMoment(event.createdAt)}</span>
              </p>
              {event.note && <p className="mt-2 whitespace-pre-line">{event.note}</p>}
            </li>
          ))}
          {item.adjustments.map((adjustment) => (
            <li key={adjustment.id} className="rounded-md border border-dashed border-border p-4">
              <p className="text-sm">
                <span className="font-medium">Ajuste de {formatPesos(adjustment.amount)}</span>
                <span className="text-muted-foreground">. {adjustment.author}, {formatMoment(adjustment.createdAt)}</span>
              </p>
              <p className="mt-2 whitespace-pre-line">{adjustment.reason}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
