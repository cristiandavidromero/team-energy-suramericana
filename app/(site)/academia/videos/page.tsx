import type { Metadata } from "next";
import Link from "next/link";

import { YouTubeEmbed } from "@/components/content/youtube-embed";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { videosPage } from "@/content/academy";
import { getVideos } from "@/lib/videos";

export function generateMetadata(): Metadata {
  return {
    alternates: { canonical: "/academia/videos" },
    title: videosPage.title,
    description: videosPage.description,
    // Sin videos, la página no debe salir en los buscadores.
    robots: getVideos().length === 0 ? { index: false } : undefined,
  };
}

export default function VideosPage() {
  const videos = getVideos();

  return (
    <>
      <PageHeader
        title={videosPage.title}
        lead={videosPage.lead}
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
                <YouTubeEmbed id={video.youtubeId} title={video.titulo} />
                <h2 className="mt-6 text-title">{video.titulo}</h2>
                <p className="mt-3 leading-relaxed text-muted-foreground">{video.resumen}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="max-w-2xl">
            <p className="text-lead">{videosPage.empty}</p>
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
