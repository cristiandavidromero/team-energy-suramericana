import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";

import { MediaSlot } from "@/components/media/media-slot";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  formatPower,
  formatPowerMw,
  getProject,
  kindLabel,
  projects,
  statusLabel,
} from "@/content/projects";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/proyectos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  const power = formatPower(project.powerKw);
  return {
    title: `${project.name}: ${power.value} ${power.unit}`,
    description: project.scope,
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

  const power = formatPower(project.powerKw);
  const mw = formatPowerMw(project.powerKw);
  const index = projects.findIndex((p) => p.slug === project.slug);
  const prev = projects[index - 1];
  const next = projects[index + 1];

  const specs = [
    { label: "Potencia", value: `${power.value} ${power.unit}${mw ? ` (${mw.replace(" ", " ")})` : ""}`, mono: true },
    { label: "Estado", value: statusLabel[project.status] },
    { label: "Tipo", value: kindLabel[project.kind] },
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
        <Container size="wide" className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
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

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link href={site.cta.href} className={buttonVariants({ size: "lg" })}>
                Solicitar un proyecto similar
              </Link>
              <Link href="/proyectos" className={buttonVariants({ variant: "outline", size: "lg" })}>
                Ver todos los proyectos
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <MediaSlot
              label="Fotos del proyecto: se integran en el Hito 4"
              className="aspect-[4/3] sm:col-span-2"
            />
            <MediaSlot label="Detalle de obra" className="aspect-square" />
            <MediaSlot label="Equipos instalados" className="aspect-square" />
          </div>
        </Container>
      </section>

      <nav aria-label="Otros proyectos" className="border-t border-border bg-paper">
        <Container size="wide" className="grid sm:grid-cols-2">
          {prev ? (
            <Link
              href={`/proyectos/${prev.slug}`}
              className="group flex flex-col gap-1 py-8 sm:pr-8"
            >
              <span className="text-sm text-muted-foreground">Proyecto anterior</span>
              <span className="font-heading text-lg font-bold group-hover:text-sun-600">{prev.name}</span>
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
              <span className="font-heading text-lg font-bold group-hover:text-sun-600">{next.name}</span>
            </Link>
          )}
        </Container>
      </nav>
    </>
  );
}
