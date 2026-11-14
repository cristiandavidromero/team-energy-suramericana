import type { Metadata } from "next";

import Image from "next/image";

import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import { aboutPage, values } from "@/content/about";
import { ProjectVideo } from "@/components/media/project-video";
import { img, teamVideo, video } from "@/content/media";

export const metadata: Metadata = {
  alternates: { canonical: "/nosotros" },
  title: "Nosotros",
  description:
    "TEAM ENERGY SURAMÉRICA S.A.S.: empresa colombiana de ingeniería solar fotovoltaica en Yopal, Casanare. Misión, visión y valores.",
};

export default function AboutPage() {
  const field = img("equipo-campo");
  const team = img("equipo");
  const intro = video(teamVideo.id);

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
          <div className="relative aspect-[4/3] overflow-hidden rounded-md lg:col-span-6">
            <Image
              src={field.src}
              alt={field.alt}
              fill
              placeholder="blur"
              blurDataURL={field.blurDataURL}
              sizes="(min-width: 1024px) 48vw, 100vw"
              className="object-cover"
            />
          </div>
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

      <Section tone="paper" aria-labelledby="equipo">
        <div className="grid items-center gap-8 md:grid-cols-12 lg:gap-10">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl md:col-span-12 lg:col-span-5">
            <Image
              src={team.src}
              alt={team.alt}
              fill
              placeholder="blur"
              blurDataURL={team.blurDataURL}
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
          <ProjectVideo
            src1080={intro.src1080}
            src720={intro.src720}
            poster={intro.poster}
            blurDataURL={intro.blurDataURL}
            title={teamVideo.title}
            aspect="portrait"
            sound
            sizes="(min-width: 1024px) 22vw, (min-width: 768px) 40vw, 80vw"
            className="mx-auto w-full max-w-xs md:col-span-5 lg:col-span-3"
          />
          <figure className="md:col-span-7 lg:col-span-4">
            <h2 id="equipo" className="text-eyebrow text-sun-500">
              El equipo detrás de cada proyecto
            </h2>
            <blockquote className="mt-5 text-headline text-balance">“{aboutPage.teamQuote}”</blockquote>
          </figure>
        </div>
      </Section>
    </>
  );
}
