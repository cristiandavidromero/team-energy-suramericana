import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/cms/back-link";
import { LeadControls } from "@/components/referrals/team-controls";
import { formatMoment } from "@/lib/format-moment";
import { leadStatusLabel, leadTransitions, modalityLabel } from "@/lib/referrals/rules";
import { undefinedIfMissing } from "@/lib/server/errors";
import { getLead } from "@/lib/server/referrals";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Prospecto" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function LeadPage({ params }: PageProps<"/admin/referidos/[id]">) {
  const access = await requirePage("referidos.gestionar");
  const { id } = await params;
  const lead = await getLead(access, id).catch(undefinedIfMissing);
  if (!lead) notFound();

  const facts: [string, string | null | undefined, boolean?][] = [
    ["Estado", leadStatusLabel[lead.status]],
    ["NIT o documento", lead.document, true],
    ["Contacto", lead.contactName],
    ["Celular", lead.phone, true],
    ["Correo", lead.email],
    ["Ciudad", lead.city],
    ["Referidor", `${lead.referrerName} (${lead.referrerEmail})`],
    ["Código", lead.code, true],
    ["Registrado", formatMoment(lead.createdAt)],
    ["Modalidad", lead.modality ? `${modalityLabel[lead.modality]}. ${lead.modalityReason ?? ""}` : "Se elige al aceptarlo"],
    ["Condiciones aplicadas", lead.appliedTermsNumber ? `Versión ${lead.appliedTermsNumber}` : "Se fijan al aceptarlo"],
  ];

  return (
    <>
      <BackLink href="/admin/referidos">Volver a referidos</BackLink>
      <h1 className="mt-2 text-headline break-words">{lead.name}</h1>
      {lead.duplicateOf && (
        <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
          Otro prospecto activo tiene la misma identificación. El referidor solo ve «En revisión». Decida si no se acepta o, si el
          otro ya se cerró, si se acepta este.
        </p>
      )}
      {/* Anuncia el estado nuevo después de cada paso. */}
      <dl aria-live="polite" className="mt-8 grid max-w-3xl gap-x-8 gap-y-3 sm:grid-cols-[auto_1fr]">
        {facts.map(([label, value, mono]) => (
          <div key={label} className="contents">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className={mono ? "font-mono break-words" : "break-words"}>{value || "No lo indicó"}</dd>
          </div>
        ))}
      </dl>
      {lead.notes && <p className="mt-6 max-w-2xl leading-relaxed whitespace-pre-line">{lead.notes}</p>}

      <section aria-labelledby="coincidencias" className="mt-14 max-w-3xl">
        <h2 id="coincidencias" className="text-title">
          Posibles duplicados
        </h2>
        {lead.matches.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {lead.matches.map((match) => (
              <li key={match.id} className="py-4">
                <Link href={`/admin/referidos/${match.id}` as Route} className="font-medium underline underline-offset-4 hover:text-sun-300">
                  {match.name}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {leadStatusLabel[match.status]}. {match.reasons.join(", ")}. Registrado: {formatMoment(match.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">No hay otros prospectos con la misma identificación, teléfono o correo.</p>
        )}
      </section>

      <section aria-labelledby="cambiar" className="mt-14">
        <h2 id="cambiar" className="text-title">
          Cambiar el estado
        </h2>
        {lead.referrerId === access.userId ? (
          <p className="mt-4 text-muted-foreground">Usted es el referidor: otra persona debe gestionarlo.</p>
        ) : (
          <LeadControls id={lead.id} version={lead.version} next={leadTransitions[lead.status]} />
        )}
      </section>

      <section aria-labelledby="historial" className="mt-14 max-w-3xl">
        <h2 id="historial" className="text-title">
          Historial
        </h2>
        <ol className="mt-5 flex flex-col gap-4">
          {lead.events.map((event) => (
            <li key={event.id} className="rounded-md border border-border bg-card p-4">
              <p className="text-sm">
                <span className="font-medium">{leadStatusLabel[event.status]}</span>
                <span className="text-muted-foreground">. {event.author}, {formatMoment(event.createdAt)}</span>
              </p>
              {event.note && <p className="mt-2 whitespace-pre-line">{event.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
