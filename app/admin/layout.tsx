import type { Metadata } from "next";
import { Suspense } from "react";

import { SignOutButton } from "@/components/access/sign-out-button";
import { AdminNav } from "@/components/admin/admin-nav";
import { Logo } from "@/components/layout/logo";
import type { Permission } from "@/lib/roles";
import { requirePage } from "@/lib/server/session";

// Estas páginas esperan a comprobar la sesión antes de mostrarse. Es a propósito:
// sus datos son privados y siempre deben estar al día.
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Panel", template: "%s | Panel de Team Energy" },
  robots: { index: false, follow: false },
  alternates: { canonical: null },
};

const sections: { label: string; href: string; permission: Permission }[] = [
  { label: "Inicio", href: "/admin", permission: "panel.entrar" },
  { label: "Proyectos", href: "/admin/proyectos", permission: "contenido.ver" },
  { label: "Contenido", href: "/admin/contenido", permission: "contenido.ver" },
  { label: "Fotos y videos", href: "/admin/archivos", permission: "contenido.ver" },
  { label: "Proyectos de clientes", href: "/admin/proyectos-clientes", permission: "proyectos_privados.gestionar" },
  { label: "Soporte", href: "/admin/soporte", permission: "soporte.atender" },
  { label: "Pagos", href: "/admin/pagos", permission: "pagos.gestionar" },
  { label: "Referidos", href: "/admin/referidos", permission: "referidos.gestionar" },
  { label: "Comisiones", href: "/admin/comisiones", permission: "comisiones.gestionar" },
  { label: "Clientes", href: "/admin/clientes", permission: "clientes.gestionar" },
  { label: "Condiciones de referidos", href: "/admin/referidos/condiciones", permission: "referidos.condiciones" },
  { label: "Usuarios", href: "/admin/usuarios", permission: "usuarios.ver" },
  { label: "Auditoría", href: "/admin/auditoria", permission: "auditoria.ver" },
  { label: "Mi cuenta", href: "/admin/cuenta", permission: "panel.entrar" },
];

// El layout no protege las páginas: cada una llama a `requirePage`.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_1fr]">
      <a
        href="#contenido"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-sm bg-white px-4 py-2.5 text-sm font-semibold text-navy-950 transition-transform focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      <div className="flex flex-col gap-6 border-b border-white/10 bg-navy-950 p-5 text-white lg:border-r lg:border-b-0 lg:p-6">
        <Logo tone="dark" />
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
      </div>
      <main id="contenido" tabIndex={-1} className="min-w-0 px-5 py-10 outline-none sm:px-8 lg:px-12 lg:py-14">
        <Suspense fallback={<p role="status">Cargando…</p>}>{children}</Suspense>
      </main>
    </div>
  );
}

async function Sidebar() {
  const access = await requirePage();
  const items = sections
    .filter((section) => access.permissions.has(section.permission))
    .map(({ label, href }) => ({ label, href }));
  // Una persona del equipo también puede ser cliente.
  if (access.portal) items.push({ label: "Mi Team Energy", href: "/mi-team-energy" });

  return (
    <>
      <AdminNav items={items} />
      <div className="flex items-center justify-between gap-4 lg:mt-auto lg:flex-col lg:items-start">
        <p className="min-w-0 text-sm">
          <span className="block truncate font-medium">{access.name}</span>
          <span className="block truncate text-white/60">{access.email}</span>
        </p>
        <SignOutButton className="shrink-0" />
      </div>
    </>
  );
}
