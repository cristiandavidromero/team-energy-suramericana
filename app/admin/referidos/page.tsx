import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { ConfirmIdentity } from "@/components/admin/confirm-identity";
import { ReviewApplication } from "@/components/referrals/team-controls";
import { formatMoment } from "@/lib/format-moment";
import { leadStatusLabel } from "@/lib/referrals/rules";
import { CONFIRMATION_MINUTES } from "@/lib/server/access";
import { listApplications, listLeads } from "@/lib/server/referrals";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Referidos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ReferralsAdminPage({ searchParams }: PageProps<"/admin/referidos">) {
  const access = await requirePage("referidos.gestionar");
  const view = (await searchParams).ver === "cerrados" ? "cerrados" : "activos";
  const [applications, leads] = await Promise.all([listApplications(access), listLeads(access, view)]);
  const tab = (value: "activos" | "cerrados", label: string) => (
    <Link
      href={`/admin/referidos?ver=${value}` as Route}
      aria-current={view === value ? "page" : undefined}
      className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground aria-[current]:font-medium aria-[current]:text-sun-500"
    >
      {label}
    </Link>
  );

  return (
    <>
      <h1 className="text-headline">Referidos</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Revise quién quiere participar y el avance de cada recomendación. Las comisiones las gestiona Finanzas.
      </p>

      <section aria-labelledby="solicitudes" className="mt-14 max-w-4xl">
        <h2 id="solicitudes" className="text-title">
          Solicitudes pendientes
        </h2>
        {applications.length > 0 && !access.confirmed && <ConfirmIdentity minutes={CONFIRMATION_MINUTES} />}
        {applications.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {applications.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm break-all text-muted-foreground">
                    {item.email}, {item.phone}, {item.city}
                  </p>
                  {item.message && <p className="mt-2 max-w-xl whitespace-pre-line">{item.message}</p>}
                  <p className="mt-1 text-sm text-muted-foreground">Recibida: {formatMoment(item.createdAt)}</p>
                </div>
                {access.confirmed && <ReviewApplication id={item.id} name={item.name} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">No hay solicitudes pendientes.</p>
        )}
      </section>

      <section aria-labelledby="prospectos" className="mt-16 max-w-4xl">
        <h2 id="prospectos" className="text-title">
          Prospectos
        </h2>
        <nav aria-label="Estado de los prospectos" className="mt-3 flex gap-5 border-b border-border">
          {tab("activos", "Activos")}
          {tab("cerrados", "Cerrados")}
        </nav>
        {leads.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {leads.map((lead) => (
              <li key={lead.id} className="py-4">
                <Link href={`/admin/referidos/${lead.id}` as Route} className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300">
                  {lead.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {leadStatusLabel[lead.status]}
                  {lead.duplicate && <span className="text-sun-300">. Posible duplicado</span>}. Referidor: {lead.referrer}.
                  Actualizado: {formatMoment(lead.updatedAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">No hay prospectos aquí.</p>
        )}
      </section>
    </>
  );
}
