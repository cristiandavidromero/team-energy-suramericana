import type { Metadata } from "next";
import Image from "next/image";
import { Volume2Icon } from "lucide-react";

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
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h2 id="empresa" className="text-headline">
              Nuestra empresa
            </h2>
            <p className="mt-6 max-w-xl text-lead text-muted-foreground">{aboutPage.company}</p>
            <p className="mt-10 max-w-lg border-l-[3px] border-sun-500 pl-6 font-heading text-xl leading-snug font-semibold text-balance">
              {aboutPage.purpose}
            </p>
          </div>

          {/* Video vertical de presentación, como protagonista de la sección */}
          <div className="relative mx-auto w-full max-w-[22rem] lg:col-span-5 lg:mr-0">
            <div
              aria-hidden
              className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(245_166_35/0.28),transparent)] blur-2xl"
            />
            <ProjectVideo
              src1080={intro.src1080}
              src720={intro.src720}
              poster={intro.poster}
              blurDataURL={intro.blurDataURL}
              title={teamVideo.title}
              aspect="portrait"
              sound
              sizes="(min-width: 1024px) 352px, 90vw"
              className="[&>div]:rounded-[2rem] [&>div]:border-white/15 [&>div]:shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]"
            />
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Volume2Icon className="size-4 text-sun-500" aria-hidden />
              Video con sonido · 16 s
            </p>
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
            <div key={value.title} className="border-t-2 border-sun-500 py-6">
              <dt className="text-title">{value.title}</dt>
              <dd className="mt-2 leading-relaxed text-muted-foreground">{value.text}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section tone="paper" aria-labelledby="equipo">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:col-span-7">
            <Image
              src={team.src}
              alt={team.alt}
              fill
              placeholder="blur"
              blurDataURL={team.blurDataURL}
              sizes="(min-width: 1024px) 56vw, 100vw"
              className="object-cover"
            />
          </div>
          <figure className="lg:col-span-5">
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
