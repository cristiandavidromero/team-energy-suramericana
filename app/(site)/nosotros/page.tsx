import type { Metadata } from "next";

import { MediaSlot } from "@/components/media/media-slot";
import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import { aboutPage, values } from "@/content/about";

export const metadata: Metadata = {
  title: "Nosotros",
  description:
    "TEAM ENERGY SURAMÉRICA S.A.S.: empresa colombiana de ingeniería solar fotovoltaica en Yopal, Casanare. Misión, visión y valores.",
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title={aboutPage.title}
        lead={aboutPage.lead}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Nosotros" }]}
      />

      <Section aria-labelledby="empresa">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <h2 id="empresa" className="text-headline">
              Nuestra empresa
            </h2>
            <p className="mt-6 max-w-xl text-lead text-muted-foreground">{aboutPage.company}</p>
            <p className="mt-10 max-w-lg border-l-[3px] border-sun-500 pl-6 font-heading text-xl leading-snug font-semibold text-balance">
              {aboutPage.purpose}
            </p>
          </div>
          <MediaSlot
            label="Foto del equipo en obra: se integra en el Hito 4"
            className="aspect-[4/3] lg:col-span-6 lg:aspect-auto lg:min-h-[28rem]"
          />
        </div>
      </Section>

      <Section tone="navy" aria-label="Misión y visión">
        <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          <div>
            <h2 className="text-eyebrow text-sun-500">Misión</h2>
            <p className="mt-5 font-heading text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-snug font-semibold text-pretty">
              {aboutPage.mission}
            </p>
          </div>
          <div>
            <h2 className="text-eyebrow text-sun-500">Visión</h2>
            <p className="mt-5 font-heading text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-snug font-semibold text-pretty">
              {aboutPage.vision}
            </p>
          </div>
        </div>
      </Section>

      <Section aria-labelledby="valores">
        <SectionHeader id="valores" title="Nuestros valores" />
        <dl className="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-5">
          {values.map((value) => (
            <div key={value.title} className="border-t-2 border-navy-900 py-6">
              <dt className="text-title">{value.title}</dt>
              <dd className="mt-2 leading-relaxed text-muted-foreground">{value.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section tone="paper" aria-label="Nuestro equipo">
        <figure className="mx-auto max-w-4xl text-center">
          <blockquote className="text-headline text-balance">“{aboutPage.teamQuote}”</blockquote>
          <figcaption className="mt-6 text-muted-foreground">El equipo de TEAM ENERGY SURAMÉRICA</figcaption>
        </figure>
      </Section>
    </>
  );
}
