import type { Metadata } from "next";
import Link from "next/link";

import { ModuleTitle, PortalFrame } from "@/components/portal/portal-frame";
import { NewCaseForm } from "@/components/support/support-forms";
import { formatMoment } from "@/lib/format-moment";
import { portalPath } from "@/lib/portal/paths";
import { caseStatusLabel } from "@/lib/portal/support";
import { loadPortalProject } from "@/lib/server/portal-page";
import { requirePortalPage } from "@/lib/server/session";
import { listClientCases } from "@/lib/server/support";

export const metadata: Metadata = { title: "Soporte" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PortalSupportPage({ params }: PageProps<"/mi-team-energy/[projectId]/soporte">) {
  const { projectId } = await params;
  const access = await requirePortalPage();
  const frame = await loadPortalProject(projectId);
  const cases = await listClientCases(access, frame.view.id);

  return (
    <PortalFrame {...frame.nav} section="soporte">
      <ModuleTitle project={frame.view} title="Soporte" />
      <p role="note" className="max-w-2xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
        <strong>Este canal no atiende emergencias.</strong> Si hay humo, chispas o riesgo para las personas, aléjese del
        sistema y llame a la línea de emergencias 123. Después, avísele a Team Energy por teléfono.
      </p>

      <section aria-labelledby="casos" className="mt-12 max-w-3xl">
        <h2 id="casos" className="text-title">
          Sus casos
        </h2>
        {cases.length > 0 ? (
          <ul className="mt-5 divide-y divide-border border-y border-border">
            {cases.map((item) => (
              <li key={item.id} className="py-4">
                <Link
                  href={portalPath(frame.view.id, `soporte/${item.id}`)}
                  className="inline-flex min-h-11 items-center font-medium break-words underline underline-offset-4 hover:text-sun-300"
                >
                  N.º {item.number}: {item.title}
                </Link>
                <p className="text-sm text-muted-foreground">
                  {caseStatusLabel[item.status]}. Actualizado: {formatMoment(item.updatedAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-muted-foreground">Todavía no ha creado casos para este proyecto.</p>
        )}
      </section>

      <section aria-labelledby="nuevo" className="mt-14">
        <h2 id="nuevo" className="text-title">
          Crear un caso
        </h2>
        <NewCaseForm projectId={frame.view.id} />
      </section>
    </PortalFrame>
  );
}
