import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/primitives/page-header";
import { Container } from "@/components/primitives/container";
import { ProjectFilters, type ProjectFilterState } from "@/components/projects/project-filters";
import { ProjectGrid } from "@/components/projects/project-grid";
import { buttonVariants } from "@/components/ui/button";
import { projectsIntro } from "@/content/home";
import { resultsPage } from "@/content/results";
import { isProjectKind, isProjectStatus, type Project } from "@/lib/projects";
import { getResults } from "@/lib/results";
import { getProjects } from "@/lib/server/public-projects";

export const metadata: Metadata = {
  alternates: { canonical: "/proyectos" },
  title: "Proyectos",
  description:
    "Portafolio de proyectos solares fotovoltaicos de TEAM ENERGY SURAMÉRICA: generación distribuida, sistemas on grid, híbridos y diseño de ingeniería.",
};

export default async function ProjectsPage({ searchParams }: PageProps<"/proyectos">) {
  const projects = await getProjects();

  return (
    <>
      <PageHeader
        title={projectsIntro.title}
        lead={projectsIntro.lead}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Proyectos" }]}
      >
        {getResults().length > 0 && (
          <Link href="/resultados" className={buttonVariants({ variant: "inverse", size: "lg", className: "mt-8" })}>
            {resultsPage.link}
          </Link>
        )}
      </PageHeader>
      <section aria-label="Portafolio" className="bg-paper py-14 sm:py-20">
        <Container size="wide">
          {/* El shell estático muestra todo el portafolio; el filtro llega con la URL. */}
          <Suspense fallback={<FilteredProjects projects={projects} filters={{}} />}>
            <FilteredProjectsFromUrl projects={projects} searchParams={searchParams} />
          </Suspense>
        </Container>
      </section>

    </>
  );
}

async function FilteredProjectsFromUrl({
  projects,
  searchParams,
}: {
  projects: Project[];
  searchParams: PageProps<"/proyectos">["searchParams"];
}) {
  const params = await searchParams;
  const filters: ProjectFilterState = {
    estado: isProjectStatus(params.estado) ? params.estado : undefined,
    tipo: isProjectKind(params.tipo) ? params.tipo : undefined,
  };
  return <FilteredProjects projects={projects} filters={filters} />;
}

function FilteredProjects({ projects, filters }: { projects: Project[]; filters: ProjectFilterState }) {
  const list = projects.filter(
    (p) => (!filters.estado || p.status === filters.estado) && (!filters.tipo || p.kinds.includes(filters.tipo)),
  );

  return (
    <>
      <ProjectFilters projects={projects} filters={filters} />
      <p className="mt-8 text-sm text-muted-foreground" role="status">
        {list.length === projects.length
          ? `${list.length} proyectos`
          : `${list.length} de ${projects.length} proyectos`}
      </p>
      <ProjectGrid projects={list} className="mt-4" />
    </>
  );
}
