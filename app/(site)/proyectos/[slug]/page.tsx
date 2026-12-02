import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { ProjectView } from "@/components/projects/project-view";
import { ResultMetrics } from "@/components/results/result-metrics";
import { buttonVariants } from "@/components/ui/button";
import { formatPower, type Project } from "@/lib/projects";
import type { Result } from "@/lib/results";
import { getResults } from "@/lib/server/site-collections";
import { getProject, getProjects } from "@/lib/server/public-projects";
import { getRedirect, getSection, type PublicData } from "@/lib/server/site-content";

// Cache Components exige al menos una ruta: si no hay proyectos, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getProjects()).map((project) => ({ slug: project.slug }));
  return params.length > 0 ? params : [{ slug: "sin-proyectos" }];
}

export async function generateMetadata({ params }: PageProps<"/proyectos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return {};
  const power = formatPower(project);
  return {
    title: `${project.name}: ${power.value} ${power.unit}`,
    description: project.scope,
    alternates: { canonical: `/proyectos/${project.slug}` },
  };
}

// Las fichas publicadas se prerenderizan; el Suspense permite navegación
// instantánea entre proyectos (el slug llega con la URL).
export default async function ProjectPage({ params }: PageProps<"/proyectos/[slug]">) {
  // Todos los datos se leen aquí, antes de conocer la dirección. Next guarda
  // datos con caché en la plantilla general de la ruta: si la ficha los leyera
  // por su cuenta, la plantilla no vencería al cambiarlos. El primer visitante
  // podría ver un proyecto oculto o no encontrar uno nuevo.
  const [projects, results, resultsPage] = await Promise.all([
    getProjects(),
    getResults(),
    getSection("pagina_resultados"),
  ]);

  return (
    <Suspense fallback={<ProjectFallback />}>
      <ProjectDetail params={params} projects={projects} allResults={results} resultsPage={resultsPage} />
    </Suspense>
  );
}

function ProjectFallback() {
  return (
    <PageHeader
      title="Cargando proyecto…"
      crumbs={[
        { label: "Inicio", href: "/" },
        { label: "Proyectos", href: "/proyectos" },
      ]}
    />
  );
}

type ProjectDetailProps = Pick<PageProps<"/proyectos/[slug]">, "params"> & {
  projects: Project[];
  allResults: Result[];
  resultsPage: PublicData["pagina_resultados"];
};

async function ProjectDetail({ params, projects, allResults, resultsPage }: ProjectDetailProps) {
  const { slug } = await params;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index === -1) {
    const current = await getRedirect("proyecto", slug);
    if (current) permanentRedirect(`/proyectos/${current}`);
    notFound();
  }

  const project = projects[index];
  const results = allResults.filter((result) => result.proyecto === project.slug);
  const prev = projects[index - 1];
  const next = projects[index + 1];

  return (
    <>
      <ProjectView project={project} />

      {results.length > 0 && (
        <Section tone="paper" aria-labelledby="resultados-proyecto">
          <h2 id="resultados-proyecto" className="mb-10 text-headline">
            {resultsPage.titulo}
          </h2>
          <div className="flex flex-col gap-12">
            {results.map((result) => (
              <div key={result.slug}>
                <ResultMetrics result={result} />
                <Link
                  href={`/resultados#${result.slug}`}
                  className={buttonVariants({ variant: "outline", size: "lg", className: "mt-6" })}
                >
                  Ver las facturas comparadas
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-8 max-w-4xl text-sm leading-relaxed text-muted-foreground">{resultsPage.aviso}</p>
        </Section>
      )}

      <nav aria-label="Otros proyectos" className="border-t border-border bg-paper">
        <Container size="wide" className="grid sm:grid-cols-2">
          {prev ? (
            <Link href={`/proyectos/${prev.slug}`} className="group flex flex-col gap-1 py-8 sm:pr-8">
              <span className="text-sm text-muted-foreground">Proyecto anterior</span>
              <span className="font-heading text-lg font-bold group-hover:text-sun-500">{prev.name}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/proyectos/${next.slug}`}
              className="group flex flex-col gap-1 border-t border-border py-8 sm:border-t-0 sm:border-l sm:pl-8 sm:text-right"
            >
              <span className="text-sm text-muted-foreground">Siguiente proyecto</span>
              <span className="font-heading text-lg font-bold group-hover:text-sun-500">{next.name}</span>
            </Link>
          )}
        </Container>
      </nav>
    </>
  );
}
