import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EmptyState, Figures, FormBox, Panel } from "@/components/admin/page-parts";
import { ManagedHeader } from "@/components/clients/managed-nav";
import { DeleteWorkLog, WorkLogForm } from "@/components/clients/work-log-form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDay, todayInBogota } from "@/lib/portal/format-day";
import { dayRates, formatNumber, manHours, totals } from "@/lib/portal/work-log";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getManagedProject } from "@/lib/server/managed-projects";
import { requirePage } from "@/lib/server/session";
import { listWorkLog } from "@/lib/server/work-log";

export const metadata: Metadata = { title: "Bitácora de obra" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

const show = (value: number | undefined, decimals = 2) => (value === undefined ? "—" : formatNumber(value, decimals));

export default async function WorkLogPage({ params }: PageProps<"/admin/proyectos-clientes/[id]/bitacora">) {
  const access = await requirePage("proyectos_privados.gestionar");
  const { id } = await params;
  const [log, project] = await Promise.all([
    listWorkLog(access, id).catch(undefinedIfMissing),
    getManagedProject(access, id).catch(undefinedIfMissing),
  ]);
  if (!log || !project) notFound();
  const sum = totals(log.entries);

  return (
    <>
      <ManagedHeader project={log.project} title="Bitácora de obra" section="bitacora" />
      <p className="mt-8 max-w-3xl border-l-2 border-sun-500 pl-4 text-lead">
        Personas, horas y lo instalado cada día, como en la hoja «Bitácora» de la plantilla. Solo la ve el equipo: el
        cliente no.
      </p>

      <Figures
        items={[
          { label: "Días registrados", value: sum.days },
          { label: "Horas-hombre", value: show(sum.hh, 1) },
          { label: "Módulos instalados", value: show(sum.modules, 0) },
          { label: "Potencia instalada (kWp)", value: show(sum.kwp, 3) },
        ]}
      />

      <Panel id="registros" title="Días de trabajo" description="Del más reciente al más antiguo. Los rendimientos se calculan solos.">
        {log.entries.length > 0 ? (
          <Table caption="Bitácora de obra" className="[&_td]:align-top">
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Actividad</TableHead>
                <TableHead className="text-right">Personas</TableHead>
                <TableHead className="text-right">Horas c/u</TableHead>
                <TableHead className="text-right">Total HH</TableHead>
                <TableHead className="text-right">Módulos</TableHead>
                <TableHead className="text-right">kWp</TableHead>
                <TableHead className="text-right">Módulos/HH</TableHead>
                <TableHead className="text-right">kWp/HH</TableHead>
                <TableHead className="text-right">kWp/persona/día</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {log.entries.map((entry) => {
                const rates = dayRates(entry);
                return (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap">{formatDay(entry.day)}</TableCell>
                    <TableCell className="min-w-48">
                      <p className="font-medium">{entry.activity}</p>
                      {entry.note && <p className="text-muted-foreground">{entry.note}</p>}
                      {entry.author && <p className="text-xs text-muted-foreground">Registró: {entry.author}</p>}
                    </TableCell>
                    <TableCell className="text-right font-mono">{entry.people}</TableCell>
                    <TableCell className="text-right font-mono">{formatNumber(entry.hoursPerPerson, 1)}</TableCell>
                    <TableCell className="text-right font-mono">{formatNumber(manHours(entry), 1)}</TableCell>
                    <TableCell className="text-right font-mono">{show(entry.modules ?? undefined, 0)}</TableCell>
                    <TableCell className="text-right font-mono">{show(entry.kwp ?? undefined, 3)}</TableCell>
                    <TableCell className="text-right font-mono">{show(rates.modulesPerHh)}</TableCell>
                    <TableCell className="text-right font-mono">{show(rates.kwpPerHh, 3)}</TableCell>
                    <TableCell className="text-right font-mono">{show(rates.kwpPerPersonDay, 3)}</TableCell>
                    <TableCell className="text-right">
                      <DeleteWorkLog projectId={id} id={entry.id} label={`${formatDay(entry.day)}, ${entry.activity}`} />
                    </TableCell>
                  </TableRow>
                );
              })}
              <TableRow className="bg-white/[0.04] font-medium">
                <TableCell colSpan={4}>Total y rendimiento promedio</TableCell>
                <TableCell className="text-right font-mono">{show(sum.hh, 1)}</TableCell>
                <TableCell className="text-right font-mono">{show(sum.modules, 0)}</TableCell>
                <TableCell className="text-right font-mono">{show(sum.kwp, 3)}</TableCell>
                <TableCell className="text-right font-mono">{show(sum.modulesPerHh)}</TableCell>
                <TableCell className="text-right font-mono">{show(sum.kwpPerHh, 3)}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableBody>
          </Table>
        ) : (
          <EmptyState>Todavía no hay días en la bitácora. Agregue el primero abajo.</EmptyState>
        )}
      </Panel>

      <Panel id="agregar" title="Agregar un día">
        <FormBox className="max-w-4xl">
          <WorkLogForm
            projectId={id}
            today={todayInBogota()}
            activities={[...new Set(project.stages.map((stage) => stage.name))]}
          />
        </FormBox>
      </Panel>
    </>
  );
}
