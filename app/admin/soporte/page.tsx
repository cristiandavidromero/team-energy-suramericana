import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

import { EmptyState, PageHeader, Status, type Tone } from "@/components/admin/page-parts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoment } from "@/lib/format-moment";
import { casePriorityLabel, caseStatusStaffLabel } from "@/lib/portal/support";
import { requirePage } from "@/lib/server/session";
import { listCases, type CaseOwner, type CaseView } from "@/lib/server/support";

export const metadata: Metadata = { title: "Soporte" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

const views: [CaseView, string][] = [
  ["abiertos", "Abiertos"],
  ["resueltos", "Resueltos"],
  ["cerrados", "Cerrados"],
];
const owners: [CaseOwner, string][] = [
  ["todos", "Todos"],
  ["mios", "Asignados a mí"],
  ["sin_asignar", "Sin asignar"],
];

const statusTone: Partial<Record<string, Tone>> = {
  abierto: "attention",
  en_proceso: "info",
  esperando_cliente: "off",
  resuelto: "ok",
  cerrado: "off",
};

const pick = <T extends string>(options: [T, string][], value: unknown) =>
  options.find(([option]) => option === value)?.[0] ?? options[0][0];

export default async function SupportPage({ searchParams }: PageProps<"/admin/soporte">) {
  const access = await requirePage("soporte.atender");
  const params = await searchParams;
  const view = pick(views, params.ver);
  const owner = pick(owners, params.de);
  const cases = await listCases(access, view, owner);
  const href = (next: { ver?: CaseView; de?: CaseOwner }) =>
    `/admin/soporte?${new URLSearchParams({ ver: next.ver ?? view, de: next.de ?? owner })}` as Route;

  const filter = (label: string, options: [string, string][], current: string, key: "ver" | "de") => (
    <nav aria-label={label} className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <ul className="flex flex-wrap gap-1">
        {options.map(([option, text]) => (
          <li key={option}>
            <Link
              href={href({ [key]: option })}
              aria-current={option === current ? "page" : undefined}
              className="inline-flex min-h-10 items-center rounded-sm border border-transparent px-3 text-sm text-muted-foreground hover:text-foreground aria-[current]:border-sun-500/40 aria-[current]:bg-sun-500/10 aria-[current]:font-medium aria-[current]:text-sun-300"
            >
              {text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <>
      <PageHeader
        title="Soporte"
        description="Casos de los clientes. Las notas internas nunca las ve el cliente, y los correos de aviso no incluyen el texto."
      />
      <div className="mt-8 flex flex-col gap-3 rounded-lg border border-border bg-card px-5 py-4">
        {filter("Estado", views, view, "ver")}
        {filter("Asignados", owners, owner, "de")}
      </div>
      {cases.length > 0 ? (
        <Table caption="Casos de soporte">
          <TableHeader>
            <TableRow>
              <TableHead className="text-right">N.º</TableHead>
              <TableHead>Caso</TableHead>
              <TableHead>Cliente y proyecto</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Prioridad</TableHead>
              <TableHead>Asignado</TableHead>
              <TableHead>Actualizado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {cases.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="text-right font-mono text-muted-foreground">{item.number}</TableCell>
                <TableCell className="min-w-56">
                  <Link href={`/admin/soporte/${item.id}`} className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline">
                    {item.title}
                  </Link>
                </TableCell>
                <TableCell className="min-w-48">
                  <p>{item.organization}</p>
                  <p className="text-muted-foreground">{item.project}</p>
                </TableCell>
                <TableCell>
                  <Status tone={statusTone[item.status] ?? "info"}>{caseStatusStaffLabel[item.status]}</Status>
                </TableCell>
                <TableCell className="whitespace-nowrap">{casePriorityLabel[item.priority]}</TableCell>
                <TableCell className="whitespace-nowrap">
                  {item.assignee ?? <span className="text-muted-foreground">Sin asignar</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">{formatMoment(item.updatedAt)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState>No hay casos con estos filtros.</EmptyState>
      )}
    </>
  );
}
