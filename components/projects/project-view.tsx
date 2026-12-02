import Link from "next/link";

import { YouTubeEmbed } from "@/components/content/youtube-embed";
import { ProjectGallery } from "@/components/media/project-gallery";
import { ProjectVideo } from "@/components/media/project-video";
import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";
import { formatPower, formatPowerMega, kindLabel, statusLabel, type Project } from "@/lib/projects";
import { cn } from "@/lib/utils";

/** Ficha de un proyecto. La usan el sitio y la vista previa del CMS. */
export function ProjectView({ project }: { project: Project }) {
  const power = formatPower(project);
  const mega = formatPowerMega(project);
  const { gallery, video } = project;
  const hasMedia = gallery.length > 0 || video !== null;

  const specs = [
    {
      label: "Potencia",
      value: `${power.value}\u00a0${power.unit}${mega ? ` (${mega.replace(" ", "\u00a0")})` : ""}`,
      mono: true,
    },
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
        <Container size="wide" className={cn("grid gap-12 lg:gap-10", hasMedia && "lg:grid-cols-12")}>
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
              {project.specs.map((spec, i) => (
                <div key={i} className="grid grid-cols-[7rem_1fr] gap-4 py-4">
                  <dt className="break-words text-muted-foreground">{spec.label}</dt>
                  <dd className="min-w-0 font-medium break-words">{spec.value}</dd>
                </div>
              ))}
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
              {video?.source === "archivo" && (
                <ProjectVideo
                  src1080={video.src1080}
                  src720={video.src720}
                  poster={video.poster}
                  blurDataURL={video.blurDataURL}
                  title={video.title}
                  caption={video.caption}
                />
              )}
              {video?.source === "youtube" && (
                <figure>
                  <YouTubeEmbed id={video.youtubeId} title={video.title} />
                  <figcaption className="mt-3">
                    <span className="block font-medium">{video.title}</span>
                    {video.caption && <span className="text-sm text-muted-foreground">{video.caption}</span>}
                  </figcaption>
                </figure>
              )}
              {gallery.length > 0 && (
                <ProjectGallery images={gallery} note={project.galleryNote || undefined} />
              )}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}
