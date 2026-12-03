import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/admin/page-parts";
import { CmsNotice } from "@/components/cms/cms-notice";
import { contentDefinitions } from "@/lib/cms/definitions";
import { adminPath, contentGroups } from "@/lib/cms/public-paths";
import { countPending } from "@/lib/server/content";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Contenido" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function ContentPage() {
  const access = await requirePage("contenido.ver");
  const pending = await countPending(access);

  return (
    <>
      <PageHeader
        title="Contenido"
        description="Textos, datos y secciones del sitio. Todos los cambios se guardan como borrador y se revisan antes de publicarse."
      />
      <CmsNotice />

      <div className="mt-12 grid max-w-5xl gap-x-12 gap-y-12 md:grid-cols-2">
        {contentGroups.map((group, i) => (
          <section key={group.title} aria-labelledby={`grupo-${i}`}>
            <h2 id={`grupo-${i}`} className="text-title">
              {group.title}
            </h2>
            <ul className="mt-4 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {group.types.map((type) => {
                const count = pending.get(type);
                return (
                  <li key={type}>
                    <Link
                      href={adminPath(type)}
                      className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 px-5 py-2 font-medium transition-colors hover:bg-white/[0.04] hover:text-sun-300"
                    >
                      <span>{contentDefinitions[type].plural}</span>
                      {count !== undefined && (
                        <span className="text-sm font-normal text-sun-300">{count} por revisar</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
