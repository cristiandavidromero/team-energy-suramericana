import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { EmptyState, PageHeader, Panel, Status } from "@/components/admin/page-parts";
import { ReviewApplication } from "@/components/referrals/team-controls";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoment } from "@/lib/format-moment";
import { leadStatusLabel } from "@/lib/referrals/rules";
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
      className="inline-flex min-h-10 items-center rounded-sm border border-transparent px-3 text-sm text-muted-foreground hover:text-foreground aria-[current]:border-sun-500/40 aria-[current]:bg-sun-500/10 aria-[current]:font-medium aria-[current]:text-sun-300"
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader
        title="Referidos"
        description="Revise quién quiere participar y el avance de cada recomendación. Las comisiones las gestiona Finanzas."
      />

      <Panel id="solicitudes" title="Solicitudes pendientes">
        {applications.length > 0 ? (
          <Table caption="Solicitudes pendientes">
            <TableHeader>
            <TableRow>
              <TableHead>Persona</TableHead>
              <TableHead>Contacto</TableHead>
              <TableHead>Mensaje</TableHead>
              <TableHead>Recibida</TableHead>
              <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
            <TableBody>
              {applications.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="min-w-40 font-medium">{item.name}</TableCell>
                  <TableCell className="min-w-48">
                    <p className="break-all">{item.email}</p>
                    <p className="text-muted-foreground">
                      {item.phone}, {item.city}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-sm min-w-48 whitespace-pre-line">{item.message || "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatMoment(item.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <ReviewApplication id={item.id} name={item.name} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>No hay solicitudes pendientes.</EmptyState>
        )}
      </Panel>

      <Panel
        id="prospectos"
        title="Prospectos"
        action={
          <nav aria-label="Estado de los prospectos" className="flex gap-1">
            {tab("activos", "Activos")}
            {tab("cerrados", "Cerrados")}
          </nav>
        }
      >
        {leads.length > 0 ? (
          <Table caption="Prospectos">
            <TableHeader>
            <TableRow>
              <TableHead>Prospecto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Referidor</TableHead>
              <TableHead>Actualizado</TableHead>
            </TableRow>
          </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="min-w-48">
                    <Link href={`/admin/referidos/${lead.id}` as Route} className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline">
                      {lead.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="whitespace-nowrap">{leadStatusLabel[lead.status]}</span>
                      {lead.duplicate && <Status tone="attention">Posible duplicado</Status>}
                    </div>
                  </TableCell>
                  <TableCell>{lead.referrer}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatMoment(lead.updatedAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>No hay prospectos aquí.</EmptyState>
        )}
      </Panel>
    </>
  );
}
