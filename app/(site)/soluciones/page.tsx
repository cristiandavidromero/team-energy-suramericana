import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckIcon } from "lucide-react";

import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import { ProcessTimeline } from "@/components/sections/process-timeline";
import { process } from "@/content/home";
import { audienceImages, img } from "@/content/media";
import { audiences, solutionLines, solutionsPage } from "@/content/solutions";
import { formatPower } from "@/lib/projects";
import { getProjects } from "@/lib/server/public-projects";

export const metadata: Metadata = {
  alternates: { canonical: "/soluciones" },
  title: "Soluciones",
  description:
    "Ingeniería fotovoltaica, suministro e instalación, legalización, mantenimiento, almacenamiento BESS y parques solares para empresas, fincas e industrias.",
};

export default async function SolutionsPage() {
  const projects = await getProjects();

  return (
    <>
      <PageHeader
        title={solutionsPage.title}
        lead={solutionsPage.lead}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Soluciones" }]}
      />

      {/* Índice de líneas */}
      <nav aria-label="Líneas de servicio" className="border-b border-border bg-background">
        <ul className="mx-auto flex max-w-[96rem] gap-1 overflow-x-auto px-5 py-3 sm:px-8 lg:px-12">
          {solutionLines.map((line) => (
            <li key={line.id} className="shrink-0">
              <a
                href={`#${line.id}`}
                className="inline-flex h-9 items-center rounded-full px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-paper hover:text-foreground"
              >
                {line.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <Section aria-label="Líneas de servicio" className="pt-6! sm:pt-10!">
        <div className="divide-y divide-border">
          {solutionLines.map((line) => {
            const related = projects.filter((p) => p.kinds.some((kind) => line.relatedKinds.includes(kind))).slice(0, 3);
            return (
              <article
                key={line.id}
                id={line.id}
                aria-labelledby={`${line.id}-title`}
                className="grid gap-8 py-14 lg:grid-cols-12 lg:gap-10 lg:py-20"
              >
                <div className="lg:col-span-5">
                  <h2 id={`${line.id}-title`} className="text-headline">
                    {line.title}
                  </h2>
                  <p className="mt-5 max-w-lg text-lead text-muted-foreground">{line.text}</p>
                </div>

                <div className="lg:col-span-4">
                  <h3 className="text-sm font-semibold">Incluye</h3>
                  <ul className="mt-4 flex flex-col gap-3">
                    {line.includes.map((item) => (
                      <li key={item} className="flex gap-3 leading-snug">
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
        <SectionHeader id="para-quien" title="Para quién trabajamos" />
        <ul className="mt-12 grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-3">
          {audiences.map((a) => {
            const photoId = audienceImages[a.title];
            const photo = photoId ? img(photoId) : undefined;
            return (
              <li key={a.title} className="flex flex-col bg-background">
                {photo && (
                  <div className="relative aspect-[3/2] overflow-hidden">
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      placeholder="blur"
                      blurDataURL={photo.blurDataURL}
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="p-8">
                  <h3 className="text-title">{a.title}</h3>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{a.text}</p>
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
              <SectionHeader id="proceso-soluciones" title={process.title} lead={process.lead} />
            </div>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <ProcessTimeline steps={process.steps} />
          </div>
        </div>
      </Section>
    </>
  );
}
