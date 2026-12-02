import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { ProgramView } from "@/components/referrals/program-view";
import { programCopy } from "@/lib/referrals/copy";
import { isPlatformConfigured } from "@/lib/server/db";
import { getProgram } from "@/lib/server/referrals";

// No se indexa ni está en el menú ni en el sitemap hasta aprobar las condiciones reales (D14).
export const metadata: Metadata = {
  title: programCopy.title,
  description: programCopy.lead,
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function ReferralsPage() {
  return (
    <Suspense fallback={<p role="status" className="p-10">Cargando…</p>}>
      <Program />
    </Suspense>
  );
}

/** Sin condiciones vigentes que se puedan usar, la página no existe. */
async function Program() {
  await connection();
  if (!isPlatformConfigured()) notFound();
  const program = await getProgram();
  if (!program) notFound();
  return <ProgramView program={program} />;
}
