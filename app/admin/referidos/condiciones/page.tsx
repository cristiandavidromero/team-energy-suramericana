import type { Metadata } from "next";

import { EmptyState, PageHeader, Panel, Status } from "@/components/admin/page-parts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { TermsButtons, TermsForm } from "@/components/referrals/team-controls";
import { formatMoment } from "@/lib/format-moment";
import { formatRate } from "@/lib/referrals/rules";
import { isOpen, listTerms } from "@/lib/server/referrals";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Condiciones de referidos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

const statusLabel = {
  borrador: "Borrador",
  vigente: "Vigente",
  retirada: "Retirada",
} as const;

export default async function TermsPage() {
  const access = await requirePage("referidos.condiciones");
  const versions = await listTerms(access);
  const current = versions.find((version) => version.status === "vigente");

  return (
    <>
      <PageHeader
        title="Condiciones de referidos"
        description="Cada versión queda fija. Para corregir algo, cree otra. Los prospectos aceptados conservan la versión con la que se aceptaron."
      />
      <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
        {current && isOpen(current)
          ? current.example
            ? "El programa funciona con una versión ficticia. Solo sirve para probarlo en este computador."
            : "El programa está abierto con condiciones reales."
          : "El programa está cerrado. Las condiciones reales deben aprobarlas Gerencia, Finanzas, Contabilidad y un abogado antes de publicarlas."}
      </p>

      <Panel id="versiones" title="Versiones">
        {versions.length > 0 ? (
          <Table caption="Versiones de las condiciones">
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">N.º</TableHead>
                <TableHead>Título</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Comercial</TableHead>
                <TableHead className="text-right">Gestionado</TableHead>
                <TableHead>Creada</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versions.map((version) => (
                <TableRow key={version.id}>
                  <TableCell className="text-right font-mono text-muted-foreground">{version.number}</TableCell>
                  <TableCell className="min-w-48 font-medium break-words">{version.title}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="whitespace-nowrap">{statusLabel[version.status]}</span>
                      {version.example && <Status tone="attention">Ficticia</Status>}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono">{formatRate(version.commercialRate)}</TableCell>
                  <TableCell className="text-right font-mono">{formatRate(version.managedRate)}</TableCell>
                  <TableCell className="whitespace-nowrap text-muted-foreground">{formatMoment(version.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <TermsButtons id={version.id} number={version.number} status={version.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía no hay versiones.</EmptyState>
        )}
      </Panel>

      <section aria-labelledby="nueva" className="mt-16">
        <h2 id="nueva" className="text-title">
          Nueva versión
        </h2>
        <TermsForm />
      </section>
    </>
  );
}
