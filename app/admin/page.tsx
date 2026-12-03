import Link from "next/link";

import { PageHeader, Tag } from "@/components/admin/page-parts";
import { adminGroups, canOpen } from "@/lib/admin-sections";
import { roleInfo } from "@/lib/roles";
import { requirePage } from "@/lib/server/session";

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function AdminPage() {
  const access = await requirePage();
  const groups = adminGroups
    .map((group) => ({ ...group, sections: group.sections.filter((section) => canOpen(access.permissions, section)) }))
    .filter((group) => group.sections.length > 0);

  return (
    <>
      <PageHeader title={`Hola, ${access.name}`} description="Este es el panel privado de Team Energy. Elija qué quiere hacer.">
        <div className="mb-4 flex flex-wrap gap-1.5">
          {access.roles.map((role) => (
            <Tag key={role}>{roleInfo[role].label}</Tag>
          ))}
        </div>
      </PageHeader>

      <div className="mt-10 flex flex-col gap-12">
        {groups.map((group, index) => (
          <section key={group.title} aria-labelledby={`grupo-${index}`}>
            <h2 id={`grupo-${index}`} className="text-title">
              {group.title}
            </h2>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {group.sections.map((section) => (
                <li key={section.href} className="overflow-hidden rounded-lg border border-border bg-card">
                  <Link
                    href={section.href}
                    className="group flex h-full flex-col gap-1.5 px-5 py-5 transition-colors outline-none hover:bg-white/[0.04] focus-visible:bg-white/[0.06] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
                  >
                    <span className="font-heading text-lg font-semibold group-hover:text-sun-300">{section.label}</span>
                    <span className="text-sm text-muted-foreground">{section.description}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
