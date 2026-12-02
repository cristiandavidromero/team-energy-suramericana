import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";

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
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-x-5">
        {options.map(([option, text]) => (
          <li key={option}>
            <Link
              href={href({ [key]: option })}
              aria-current={option === current ? "page" : undefined}
              className="inline-flex min-h-11 items-center text-muted-foreground hover:text-foreground aria-[current]:font-medium aria-[current]:text-sun-500"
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
      <h1 className="text-headline">Soporte</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Casos de los clientes. Las notas internas nunca las ve el cliente, y los correos de aviso no incluyen el texto.
      </p>
      <div className="mt-10 flex flex-col gap-1 border-y border-border py-2">
        {filter("Estado de los casos", views, view, "ver")}
        {filter("Persona asignada", owners, owner, "de")}
      </div>
      {cases.length > 0 ? (
        <ul className="mt-8 max-w-5xl divide-y divide-border border-y border-border">
          {cases.map((item) => (
            <li key={item.id} className="py-4">
              <Link href={`/admin/soporte/${item.id}`} className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300">
                N.º {item.number}: {item.title}
              </Link>
              <p className="text-sm text-muted-foreground">
                {item.organization}, {item.project}. {caseStatusStaffLabel[item.status]}. Prioridad{" "}
                {casePriorityLabel[item.priority].toLowerCase()}. {item.assignee ?? "Sin asignar"}. Actualizado:{" "}
                {formatMoment(item.updatedAt)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8">No hay casos con estos filtros.</p>
      )}
    </>
  );
}
