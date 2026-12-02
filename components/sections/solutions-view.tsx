import Link from "next/link";
import { CheckIcon } from "lucide-react";

import { CmsPhoto } from "@/components/media/cms-photo";
import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import { formatPower } from "@/lib/projects";
import { getProjects } from "@/lib/server/public-projects";
import type { PublicData } from "@/lib/server/site-content";

import { ProcessTimeline } from "./process-timeline";

type SolutionsViewProps = {
  content: PublicData["pagina_soluciones"];
  process: PublicData["pagina_inicio"]["proceso"];
};

/** Soluciones. La usan el sitio y la vista previa del CMS. */
export async function SolutionsView({ content, process }: SolutionsViewProps) {
  const projects = await getProjects();

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Soluciones" }]}
      />

      {/* Índice de líneas */}
      <nav aria-label="Líneas de servicio" className="border-b border-border bg-background">
        <ul className="mx-auto flex max-w-[96rem] gap-1 overflow-x-auto px-5 py-3 sm:px-8 lg:px-12">
          {content.lineas.map((line) => (
            <li key={line.ancla} className="shrink-0">
              <a
                href={`#${line.ancla}`}
                className="inline-flex h-9 items-center rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-paper hover:text-foreground"
              >
                {line.titulo}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Section aria-label="Líneas de servicio" className="pt-6! sm:pt-10!">
        <div className="divide-y divide-border">
          {content.lineas.map((line) => {
            const related = projects.filter((p) => p.kinds.some((kind) => line.tipos.includes(kind))).slice(0, 3);
            return (
              <article
                key={line.ancla}
                id={line.ancla}
                aria-labelledby={`${line.ancla}-title`}
                className="grid gap-8 py-14 lg:grid-cols-12 lg:gap-10 lg:py-20"
              >
                <div className="lg:col-span-5">
                  <h2 id={`${line.ancla}-title`} className="text-headline">
                    {line.titulo}
                  </h2>
                  <p className="mt-5 max-w-lg text-lead text-muted-foreground">{line.texto}</p>
                </div>

                <div className="lg:col-span-4">
                  <h3 className="text-sm font-semibold">Incluye</h3>
                  <ul className="mt-4 flex flex-col gap-3">
                    {line.incluye.map((item, i) => (
                      <li key={i} className="flex gap-3 leading-snug">
                        <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-sun-600" strokeWidth={2.5} />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {related.length > 0 && (
                  <div className="lg:col-span-3">
                    <h3 className="text-sm font-semibold">En nuestro portafolio</h3>
                    <ul className="mt-4 flex flex-col divide-y divide-border rounded-md border border-border">
                      {related.map((project) => {
                        const power = formatPower(project);
                        return (
                          <li key={project.slug}>
                            <Link
                              href={`/proyectos/${project.slug}`}
                              className="flex items-baseline justify-between gap-3 px-4 py-3 transition-colors hover:bg-paper"
                            >
                              <span translate="no" className="font-medium">
                                {project.name}
                              </span>
                              <span className="font-mono text-sm whitespace-nowrap text-muted-foreground">
                                {power.value}&nbsp;{power.unit}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </Section>

      <Section tone="paper" aria-labelledby="para-quien">
        <SectionHeader id="para-quien" title={content.titulo_publicos} />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
          {content.publicos.map((a, i) => {
            return (
              <li key={i} className="flex flex-col bg-background">
                {a.foto && (
                  <div className="relative aspect-[3/2] overflow-hidden">
                    <CmsPhoto photo={a.foto} sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  </div>
                )}
                <div className="p-8">
                  <h3 className="text-title">{a.titulo}</h3>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{a.texto}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section aria-labelledby="proceso-soluciones">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-32">
              <SectionHeader id="proceso-soluciones" title={process.titulo} lead={process.texto} />
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <ProcessTimeline steps={process.pasos} />
          </div>
        </div>
      </Section>
    </>
  );
}
