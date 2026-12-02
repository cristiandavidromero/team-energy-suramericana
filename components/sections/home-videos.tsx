import { ProjectVideo } from "@/components/media/project-video";
import { Section, SectionHeader } from "@/components/primitives/section";
import type { PublicData } from "@/lib/server/site-content";
import { cn } from "@/lib/utils";

/** Videos de obra en tres columnas (cada uno carga al pulsar). */
export function HomeVideos({ content }: { content: PublicData["pagina_inicio"]["videos"] }) {
  if (content.lista.length === 0) return null;

  return (
    <Section tone="paper" aria-labelledby="en-obra">
      <SectionHeader
        id="en-obra"
        kicker={content.etiqueta}
        title={content.titulo}
        lead={content.texto}
        className="mb-12"
      />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {content.lista.map(
          ({ video, titulo, texto }, i) =>
            video && (
              <ProjectVideo
                key={i}
                src1080={video.src1080}
                src720={video.src720}
                poster={video.poster}
                blurDataURL={video.blurDataURL}
                title={titulo}
                caption={texto}
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                className={cn(i === 0 && "md:col-span-2 lg:col-span-1")}
              />
            ),
        )}
      </div>
    </Section>
  );
}
