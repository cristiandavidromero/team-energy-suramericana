import Link from "next/link";

import { YouTubeEmbed } from "@/components/content/youtube-embed";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import type { PublicData } from "@/lib/server/site-content";
import type { Video } from "@/lib/videos";

type VideosViewProps = { content: PublicData["pagina_academia"]["videos"]; videos: Video[] };

/** Videos educativos. La usan el sitio y la vista previa del CMS. */
export function VideosView({ content, videos }: VideosViewProps) {
  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[
          { label: "Inicio", href: "/" },
          { label: "Academia", href: "/academia" },
          { label: "Videos educativos" },
        ]}
      />

      <Section aria-label="Videos">
        {videos.length > 0 ? (
          <ul className="grid gap-x-10 gap-y-16 lg:grid-cols-2">
            {videos.map((video) => (
              <li key={video.slug} id={video.slug} className="scroll-mt-28">
                {/* En un borrador puede faltar el enlace. */}
                {video.youtubeId && <YouTubeEmbed id={video.youtubeId} title={video.titulo} />}
                <h2 className="mt-6 text-title">{video.titulo}</h2>
                <p className="mt-3 leading-relaxed text-muted-foreground">{video.resumen}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="max-w-2xl">
            <p className="text-lead">{content.vacio}</p>
            <Link
              href="/academia/articulos"
              className={buttonVariants({ variant: "outline", size: "lg", className: "mt-8" })}
            >
              Leer los artículos técnicos
            </Link>
          </div>
        )}
      </Section>
    </>
  );
}
