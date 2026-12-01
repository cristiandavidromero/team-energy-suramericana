import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { Logo } from "@/components/layout/logo";
import { isPlatformConfigured } from "@/lib/server/db";

// Estas páginas esperan a comprobar la sesión antes de mostrarse. Es a propósito:
// sus datos son privados y siempre deben estar al día.
export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

export default function AccessLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate flex min-h-dvh flex-col items-center justify-center bg-navy-950 px-5 py-12">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
      <Logo tone="dark" />
      <main className="mt-10 w-full max-w-md rounded-md border border-white/15 bg-background p-6 sm:p-10">
        <Suspense fallback={<p role="status">Cargando…</p>}>
          <WhenConfigured>{children}</WhenConfigured>
        </Suspense>
      </main>
    </div>
  );
}

/** Sin base de datos configurada, estas páginas no existen. */
async function WhenConfigured({ children }: { children: React.ReactNode }) {
  await connection();
  if (!isPlatformConfigured()) notFound();
  return children;
}
