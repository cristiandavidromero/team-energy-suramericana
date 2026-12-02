import type { Metadata } from "next";

import { Rivets } from "@/components/primitives/rivets";
import { AcceptTerms, LeadForm, WithdrawLead } from "@/components/referrals/referrer-controls";
import { TermsText } from "@/components/referrals/terms-text";
import { formatMoment } from "@/lib/format-moment";
import { formatPesos } from "@/lib/portal/payments";
import { commissionStatusLabel, leadStatusLabel } from "@/lib/referrals/rules";
import { getReferrerHome } from "@/lib/server/referrals";
import { requireReferrerPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Mis recomendaciones" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ReferrerPanelPage() {
  const access = await requireReferrerPage();
  const home = await getReferrerHome(access);

  return (
    <>
      <h1 className="text-headline">Mis recomendaciones</h1>
      {home.terms?.example && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          <strong>Ejemplo ficticio.</strong> Estas condiciones solo existen para probar el programa en este computador.
        </p>
      )}
      {!home.open && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          El programa no está recibiendo recomendaciones en este momento. Puede seguir consultando las que ya registró.
        </p>
      )}

      {home.terms && !home.acceptedCurrent && (
        <section aria-labelledby="condiciones" className="mt-12 max-w-3xl">
          <h2 id="condiciones" className="text-title">
            Condiciones, versión {home.terms.number}
          </h2>
          <p className="mt-3 text-muted-foreground">Antes de recomendar, lea y acepte las condiciones vigentes.</p>
          <TermsText terms={home.terms} />
          <div className="mt-8">
            <AcceptTerms termsId={home.terms.id} number={home.terms.number} />
          </div>
        </section>
      )}

      {home.code && (
        <div className="relative mt-12 max-w-md rounded-md border border-white/15 bg-navy-950 p-7 text-white">
          <Rivets />
          <p className="text-sm text-white/70">Su código de referidor</p>
          <p className="mt-2 font-mono text-2xl text-sun-500">{home.code}</p>
          <p className="mt-4 text-sm text-white/70">Identifica sus recomendaciones. No sirve para ingresar.</p>
        </div>
      )}

      {home.open && home.acceptedCurrent && (
        <section aria-labelledby="recomendar" className="mt-14">
          <h2 id="recomendar" className="text-title">
            Recomendar a alguien
          </h2>
          <LeadForm />
        </section>
      )}

      <section aria-labelledby="lista" className="mt-14 max-w-4xl">
        <h2 id="lista" className="text-title">
          Sus recomendaciones
        </h2>
        {home.leads.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {home.leads.map((lead) => (
              <li key={lead.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div className="min-w-0">
                  <p className="font-medium break-words">{lead.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {leadStatusLabel[lead.status]}. Registrada: {formatMoment(lead.createdAt)}
                  </p>
                  {lead.commission && (
                    <p className="mt-1 text-sm">
                      Comisión {commissionStatusLabel[lead.commission.status].toLowerCase()}:{" "}
                      <span className="font-mono text-sun-300">{formatPesos(lead.commission.amount)}</span>
                    </p>
                  )}
                </div>
                {(lead.status === "recibido" || lead.status === "en_revision") && <WithdrawLead id={lead.id} name={lead.name} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">Todavía no ha registrado recomendaciones.</p>
        )}
        <p className="mt-6 max-w-2xl text-sm text-muted-foreground">
          Por privacidad, no mostramos los detalles de la negociación. El valor de una comisión aparece cuando está aprobada; los
          impuestos y las retenciones los confirma Contabilidad.
        </p>
      </section>
    </>
  );
}
