import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { SignOutButton } from "@/components/access/sign-out-button";
import { Logo } from "@/components/layout/logo";
import { portalPath } from "@/lib/portal/paths";
import { requirePortalPage } from "@/lib/server/session";

// Estas páginas esperan a comprobar la sesión antes de mostrarse. Es a propósito:
// sus datos son privados y siempre deben estar al día.
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Mi Team Energy", template: "%s | Mi Team Energy" },
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

const container = "mx-auto w-full max-w-7xl px-5 sm:px-8";

// El layout no protege las páginas: cada una llama a `requirePortalPage`.
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh">
      <a
        href="#contenido"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-sm bg-white px-4 py-2.5 text-sm font-semibold text-navy-950 transition-transform focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      <header className="border-b border-white/10 bg-navy-950 text-white">
        <div className={`${container} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4`}>
          <Logo tone="dark" />
          <Suspense fallback={null}>
            <Account />
          </Suspense>
        </div>
      </header>
      <main id="contenido" tabIndex={-1} className={`${container} py-10 outline-none lg:py-14`}>
        <Suspense fallback={<p role="status">Cargando…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Account() {
  const access = await requirePortalPage();
  const linkClass = "inline-flex min-h-11 items-center px-3 font-medium text-white/80 hover:text-white";
  return (
    <nav aria-label="Mi Team Energy" className="-mx-3 flex flex-wrap items-center">
      <Link href={portalPath()} className={linkClass}>
        Mi Team Energy
      </Link>
      {/* Una persona del equipo también puede ser cliente. */}
      {access.permissions.has("panel.entrar") && (
        <Link href="/admin" className={linkClass}>
          Panel
        </Link>
      )}
      {access.referrals && (
        <Link href="/referidos/panel" className={linkClass}>
          Mis recomendaciones
        </Link>
      )}
      <Link href={portalPath("cuenta")} className={linkClass}>
        Mi cuenta
      </Link>
      <SignOutButton />
    </nav>
  );
}
