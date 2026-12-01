import Link from "next/link";

import { projectKinds, projectStatuses } from "@/lib/cms/project-data";
import { kindLabel, statusLabel, type Project, type ProjectKind, type ProjectStatus } from "@/lib/projects";
import { cn } from "@/lib/utils";

export type ProjectFilterState = {
  estado?: ProjectStatus;
  tipo?: ProjectKind;
};

function hrefFor(next: ProjectFilterState) {
  const params = new URLSearchParams();
  if (next.estado) params.set("estado", next.estado);
  if (next.tipo) params.set("tipo", next.tipo);
  const query = params.toString();
  return query ? `/proyectos?${query}` : "/proyectos";
}

/** Filtros como enlaces: el estado vive en la URL y se puede compartir. */
export function ProjectFilters({ projects, filters }: { projects: Project[]; filters: ProjectFilterState }) {
  const groups = [
    {
      label: "Estado",
      key: "estado" as const,
      options: projectStatuses.map((value) => ({
        value,
        label: statusLabel[value],
        count: projects.filter((p) => p.status === value).length,
      })),
    },
    {
      label: "Tipo",
      key: "tipo" as const,
      options: projectKinds.map((value) => ({
        value,
        label: kindLabel[value],
        count: projects.filter((p) => p.kinds.includes(value)).length,
      })),
    },
  ];

  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:gap-12">
      {groups.map((group) => {
        const current = filters[group.key];
        return (
          <nav key={group.key} aria-label={`Filtrar por ${group.label.toLowerCase()}`}>
            <p className="mb-2.5 text-sm font-semibold">{group.label}</p>
            <ul className="flex flex-wrap gap-2">
              <li>
                <FilterLink href={hrefFor({ ...filters, [group.key]: undefined })} active={!current}>
                  Todos
                </FilterLink>
              </li>
              {/* Solo opciones con proyectos */}
              {group.options.filter((option) => option.count > 0).map((option) => (
                <li key={option.value}>
                  <FilterLink
                    href={hrefFor({ ...filters, [group.key]: option.value })}
                    active={current === option.value}
                  >
                    {option.label}
                    <span className="font-mono text-xs opacity-60">{option.count}</span>
                  </FilterLink>
                </li>
              ))}
            </ul>
          </nav>
        );
      })}
    </div>
  );
}

function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors",
        active
          ? "border-sun-500 bg-sun-500 text-navy-950"
          : "border-input bg-card text-foreground hover:border-white/40",
      )}
    >
      {children}
    </Link>
  );
}
