import type { Metadata } from "next";

import { ConfirmIdentity } from "@/components/admin/confirm-identity";
import { TermsButtons, TermsForm } from "@/components/referrals/team-controls";
import { formatMoment } from "@/lib/format-moment";
import { formatRate } from "@/lib/referrals/rules";
import { CONFIRMATION_MINUTES } from "@/lib/server/access";
import { isOpen, listTerms } from "@/lib/server/referrals";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Condiciones de referidos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

const statusLabel = { borrador: "Borrador", vigente: "Vigente", retirada: "Retirada" } as const;

export default async function TermsPage() {
  const access = await requirePage("referidos.condiciones");
  const versions = await listTerms(access);
  const current = versions.find((version) => version.status === "vigente");

  return (
    <>
      <h1 className="text-headline">Condiciones de referidos</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Cada versión queda fija. Para corregir algo, cree otra. Los prospectos aceptados conservan la versión con la que se
        aceptaron.
      </p>
      <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
        {current && isOpen(current)
          ? current.example
            ? "El programa funciona con una versión ficticia. Solo sirve para probarlo en este computador."
            : "El programa está abierto con condiciones reales."
          : "El programa está cerrado. Las condiciones reales deben aprobarlas Gerencia, Finanzas, Contabilidad y un abogado antes de publicarlas."}
      </p>
      {!access.confirmed && <ConfirmIdentity minutes={CONFIRMATION_MINUTES} />}

      <section aria-labelledby="versiones" className="mt-14 max-w-4xl">
        <h2 id="versiones" className="text-title">
          Versiones
        </h2>
        {versions.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {versions.map((version) => (
              <li key={version.id} className="flex flex-wrap items-start justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium break-words">
                    Versión {version.number}: {version.title}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {statusLabel[version.status]}
                    {version.example && <span className="text-sun-300">. Ficticia</span>}. Comercial{" "}
                    {formatRate(version.commercialRate)}, gestionado {formatRate(version.managedRate)}. Creada:{" "}
                    {formatMoment(version.createdAt)}
                  </p>
                </div>
                {access.confirmed && <TermsButtons id={version.id} number={version.number} status={version.status} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">Todavía no hay versiones.</p>
        )}
      </section>

      {access.confirmed && (
        <section aria-labelledby="nueva" className="mt-16">
          <h2 id="nueva" className="text-title">
            Nueva versión
          </h2>
          <TermsForm />
        </section>
      )}
    </>
  );
}
