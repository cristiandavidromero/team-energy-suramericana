import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { OpenCommission } from "@/components/referrals/team-controls";
import { formatMoment } from "@/lib/format-moment";
import { formatPesos } from "@/lib/portal/payments";
import { commissionStatusLabel } from "@/lib/referrals/rules";
import { listCommissions } from "@/lib/server/commissions";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Comisiones" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function CommissionsPage() {
  const access = await requirePage("comisiones.gestionar");
  const { pending, commissions } = await listCommissions(access);

  return (
    <>
      <h1 className="text-headline">Comisiones</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Tres personas distintas solicitan, aprueban y registran el pago de cada comisión. Ninguna puede ser el referidor.
      </p>

      <section aria-labelledby="abrir" className="mt-14 max-w-4xl">
        <h2 id="abrir" className="text-title">
          Prospectos ganados sin comisión
        </h2>
        {pending.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {pending.map((lead) => (
              <li key={lead.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div>
                  <p className="font-medium">{lead.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Referidor: {lead.referrer}. Ganado: {formatMoment(lead.updatedAt)}
                  </p>
                </div>
                <OpenCommission leadId={lead.id} name={lead.name} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">No hay prospectos ganados pendientes.</p>
        )}
      </section>

      <section aria-labelledby="lista" className="mt-16 max-w-4xl">
        <h2 id="lista" className="text-title">
          Comisiones
        </h2>
        {commissions.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {commissions.map((item) => (
              <li key={item.id} className="grid gap-1 py-4 sm:grid-cols-[1fr_auto] sm:gap-x-6">
                <div>
                  <Link href={`/admin/comisiones/${item.id}` as Route} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 hover:text-sun-300">
                    {item.lead}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {commissionStatusLabel[item.status]}. Referidor: {item.referrer}
                  </p>
                </div>
                <p className="font-mono sm:text-right">{item.amount === null ? "Sin calcular" : formatPesos(item.amount)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">Todavía no hay comisiones.</p>
        )}
      </section>
    </>
  );
}
