import { ProjectVideo } from "@/components/media/project-video";
import { Section, SectionHeader } from "@/components/primitives/section";
import { homeVideos, video } from "@/content/media";
import { cn } from "@/lib/utils";

/** Videos de obra en tres columnas (cada uno carga al pulsar). */
export function HomeVideos() {
  return (
    <Section tone="paper" aria-labelledby="en-obra">
      <SectionHeader
        id="en-obra"
        kicker="En obra"
        title="Así trabajamos en campo."
        lead="Montaje, puesta en marcha y sistemas en operación, grabados por nuestro equipo y desde el aire."
        className="mb-12"
      />
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {homeVideos.map((item, i) => {
          const clip = video(item.id);
          return (
            <ProjectVideo
              key={item.id}
              src1080={clip.src1080}
              src720={clip.src720}
              poster={clip.poster}
              blurDataURL={clip.blurDataURL}
              title={item.title}
              caption={item.caption}
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className={cn(i === 0 && "md:col-span-2 lg:col-span-1")}
            />
          );
        })}
      </div>
    </Section>
  );
}
