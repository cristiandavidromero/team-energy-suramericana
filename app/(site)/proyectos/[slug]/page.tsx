import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { ProjectGallery } from "@/components/media/project-gallery";
import { ProjectVideo } from "@/components/media/project-video";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { ResultMetrics } from "@/components/results/result-metrics";
import { buttonVariants } from "@/components/ui/button";
import {
  formatPower,
  formatPowerMw,
  getProject,
  kindLabel,
  projects,
  statusLabel,
} from "@/content/projects";
import { projectGalleries, projectVideos, video } from "@/content/media";
import { resultsPage } from "@/content/results";
import { site } from "@/content/site";
import { getResults } from "@/lib/results";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/proyectos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const power = formatPower(project);
  return {
    title: `${project.name}: ${power.value} ${power.unit}`,
    description: project.scope,
    alternates: { canonical: `/proyectos/${project.slug}` },
  };
}

// Las 9 fichas se prerenderizan; el Suspense permite navegación instantánea
// entre proyectos (el slug llega con la URL).
export default function ProjectPage({ params }: PageProps<"/proyectos/[slug]">) {
  return (
    <Suspense fallback={<ProjectFallback />}>
      <ProjectDetail params={params} />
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

async function ProjectDetail({ params }: { params: PageProps<"/proyectos/[slug]">["params"] }) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) notFound();

  const power = formatPower(project);
  const mw = formatPowerMw(project.powerKw);
  const gallery = projectGalleries[project.slug];
  const projectVideo = projectVideos[project.slug];
  const clip = projectVideo ? video(projectVideo.id) : undefined;
  const hasMedia = Boolean(gallery || clip);
  const results = getResults().filter((result) => result.proyecto === project.slug);
  const index = projects.findIndex((p) => p.slug === project.slug);
  const prev = projects[index - 1];
  const next = projects[index + 1];

  const specs = [
    { label: "Potencia", value: `${power.value} ${power.unit}${mw ? ` (${mw.replace(" ", " ")})` : ""}`, mono: true },
    { label: "Estado", value: statusLabel[project.status] },
    ...(project.kinds.length > 0
      ? [{ label: "Tipo", value: project.kinds.map((kind) => kindLabel[kind]).join(" / ") }]
      : []),
  ];

  return (
    <>
      <PageHeader
        title={project.name}
        crumbs={[
          { label: "Inicio", href: "/" },
          { label: "Proyectos", href: "/proyectos" },
          { label: project.name },
        ]}
      >
        <p className="mt-6 flex items-baseline gap-2" data-numeric>
          <span className="font-heading text-[clamp(3rem,2rem+5vw,6rem)] leading-none font-extrabold tracking-[-0.03em] text-sun-500 [font-stretch:115%]">
            {power.value}
          </span>
          <span className="font-mono text-xl text-white/70">{power.unit}</span>
        </p>
      </PageHeader>

      <section aria-label="Ficha técnica" className="py-14 sm:py-20">
        <Container
          size="wide"
          className={cn("grid gap-12 lg:gap-10", hasMedia && "lg:grid-cols-12")}
        >
          <div className={hasMedia ? "lg:col-span-5" : "max-w-3xl"}>
            <h2 className="font-heading text-xl font-bold">Ficha técnica</h2>
            <dl className="mt-6 divide-y divide-border border-y border-border">
              {specs.map((spec) => (
                <div key={spec.label} className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                  <dt className="text-muted-foreground">{spec.label}</dt>
                  <dd className={cn("font-medium", spec.mono && "font-mono")}>{spec.value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                <dt className="text-muted-foreground">Alcance</dt>
                <dd className="leading-relaxed">{project.scope}</dd>
              </div>
              {project.details && (
                <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                  <dt className="text-muted-foreground">Equipos</dt>
                  <dd className="leading-relaxed">{project.details}</dd>
                </div>
              )}
            </dl>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link href={site.cta.href} className={buttonVariants({ size: "lg" })}>
                Solicitar un proyecto similar
              </Link>
              <Link href="/proyectos" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Ver todos los proyectos
              </Link>
            </div>
          </div>

          {hasMedia && (
            <div className="flex flex-col gap-8 lg:col-span-7">
              {clip && projectVideo && (
                <ProjectVideo
                  src1080={clip.src1080}
                  src720={clip.src720}
                  poster={clip.poster}
                  blurDataURL={clip.blurDataURL}
                  title={projectVideo.title}
                  caption={projectVideo.caption}
                />
              )}
              {gallery && <ProjectGallery images={gallery.images} note={gallery.note} />}
            </div>
          )}
        </Container>
      </section>

      {results.length > 0 && (
        <Section tone="paper" aria-labelledby="resultados-proyecto">
          <h2 id="resultados-proyecto" className="mb-10 text-headline">
            {resultsPage.title}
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
          <p className="mt-8 max-w-4xl text-sm leading-relaxed text-muted-foreground">{resultsPage.caveat}</p>
        </Section>
      )}

      <nav aria-label="Otros proyectos" className="border-t border-border bg-paper">
        <Container size="wide" className="grid sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/proyectos/${prev.slug}`}
              className="group flex flex-col gap-1 py-8 sm:pr-8"
            >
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
