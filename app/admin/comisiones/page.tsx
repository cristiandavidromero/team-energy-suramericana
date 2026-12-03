import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { EmptyState, PageHeader, Panel } from "@/components/admin/page-parts";
import { OpenCommission } from "@/components/referrals/team-controls";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
      <PageHeader
        title="Comisiones"
        description="Tres personas distintas solicitan, aprueban y registran el pago de cada comisión. Ninguna puede ser el referidor."
      />

      <Panel id="abrir" title="Prospectos ganados sin comisión">
        {pending.length > 0 ? (
          <Table caption="Prospectos ganados sin comisión">
            <TableHeader>
            <TableRow>
              <TableHead>Prospecto</TableHead>
              <TableHead>Referidor</TableHead>
              <TableHead>Ganado</TableHead>
              <TableHead className="text-right"><span className="sr-only">Acciones</span></TableHead>
            </TableRow>
          </TableHeader>
            <TableBody>
              {pending.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="min-w-48 font-medium">{lead.name}</TableCell>
                  <TableCell>{lead.referrer}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatMoment(lead.updatedAt)}</TableCell>
                  <TableCell className="text-right">
                    <OpenCommission leadId={lead.id} name={lead.name} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>No hay prospectos ganados pendientes.</EmptyState>
        )}
      </Panel>

      <Panel id="lista" title="Comisiones">
        {commissions.length > 0 ? (
          <Table caption="Comisiones">
            <TableHeader>
            <TableRow>
              <TableHead>Prospecto</TableHead>
              <TableHead>Referidor</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Valor</TableHead>
            </TableRow>
          </TableHeader>
            <TableBody>
              {commissions.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="min-w-48">
                    <Link href={`/admin/comisiones/${item.id}` as Route} className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline">
                      {item.lead}
                    </Link>
                  </TableCell>
                  <TableCell>{item.referrer}</TableCell>
                  <TableCell className="whitespace-nowrap">{commissionStatusLabel[item.status]}</TableCell>
                  <TableCell className="text-right font-mono whitespace-nowrap">
                    {item.amount === null ? "Sin calcular" : formatPesos(item.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía no hay comisiones.</EmptyState>
        )}
      </Panel>
    </>
  );
}
