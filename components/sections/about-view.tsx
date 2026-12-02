import { Volume2Icon } from "lucide-react";

import { CmsPhoto } from "@/components/media/cms-photo";
import { ProjectVideo } from "@/components/media/project-video";
import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import type { PublicData } from "@/lib/server/site-content";

/** Nosotros. La usan el sitio y la vista previa del CMS. */
export function AboutView({ content }: { content: PublicData["pagina_nosotros"] }) {
  const { video: intro } = content.video;

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Nosotros" }]}
      />

      <Section aria-labelledby="empresa">
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h2 id="empresa" className="text-headline">
              Nuestra empresa
            </h2>
            <p className="mt-6 max-w-xl text-lead text-muted-foreground">{content.empresa}</p>
            <p className="mt-10 max-w-lg border-l-[3px] border-sun-500 pl-6 font-heading text-xl leading-snug font-semibold text-balance">
              {content.proposito}
            </p>
          </div>

          {/* Video vertical de presentación, como protagonista de la sección */}
          <div className="relative mx-auto w-full max-w-[22rem] lg:col-span-5 lg:mr-0">
            <div
              aria-hidden
              className="absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(245_166_35/0.28),transparent)] blur-2xl"
            />
            {intro && (
              <ProjectVideo
                src1080={intro.src1080}
                src720={intro.src720}
                poster={intro.poster}
                blurDataURL={intro.blurDataURL}
                title={content.video.titulo}
                aspect="portrait"
                sound
                sizes="(min-width: 1024px) 352px, 90vw"
                className="[&>div]:rounded-[2rem] [&>div]:border-white/15 [&>div]:shadow-[0_40px_80px_-30px_rgb(0_0_0/0.8)]"
              />
            )}
            <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Volume2Icon className="size-4 text-sun-500" aria-hidden />
              {content.video.nota}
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
              {content.mision}
            </p>
          </div>
          <div>
            <h2 className="text-eyebrow text-sun-500">Visión</h2>
            <p className="mt-5 font-heading text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-snug font-semibold text-pretty">
              {content.vision}
            </p>
          </div>
        </div>
      </Section>

      <Section aria-labelledby="valores">
        <SectionHeader id="valores" title="Nuestros valores" />
        <dl className="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-5">
          {content.valores.map((value, i) => (
            <div key={i} className="border-t-2 border-sun-500 py-6">
              <dt className="text-title">{value.titulo}</dt>
              <dd className="mt-2 leading-relaxed text-muted-foreground">{value.texto}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section tone="paper" aria-labelledby="equipo">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl lg:col-span-7">
            <CmsPhoto
              photo={content.foto_equipo}
              sizes="(min-width: 1024px) 56vw, 100vw"
              className="object-cover"
            />
          </div>
          <figure className="lg:col-span-5">
            <h2 id="equipo" className="text-eyebrow text-sun-500">
              {content.titulo_equipo}
            </h2>
            <blockquote className="mt-5 text-headline text-balance">“{content.frase_equipo}”</blockquote>
          </figure>
        </div>

        {/* Personas que autorizaron publicar sus datos. Sin personas, no aparece. */}
        {content.equipo.length > 0 && (
          <ul className="mt-16 grid gap-x-6 gap-y-12 border-t border-border pt-12 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
            {content.equipo.map((person, i) => (
              <li key={i}>
                {person.foto && (
                  <div className="relative mb-5 aspect-[4/5] overflow-hidden rounded-md">
                    <CmsPhoto
                      photo={person.foto}
                      sizes="(min-width: 1024px) 23vw, (min-width: 640px) 45vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                )}
                <h3 translate="no" className="text-title">
                  {person.nombre}
                </h3>
                <p className="mt-1 text-sun-300">{person.cargo}</p>
                {person.descripcion && (
                  <p className="mt-3 leading-relaxed text-muted-foreground">{person.descripcion}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}
