"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { PlayIcon } from "lucide-react";

import { cn } from "@/lib/utils";

type ProjectVideoProps = {
  src1080: string;
  src720: string;
  poster: string;
  blurDataURL: string;
  title: string;
  caption?: string;
  /** `portrait` para videos verticales (9:16). */
  aspect?: "video" | "portrait";
  /** Reproduce con sonido (el clic del visitante lo permite). */
  sound?: boolean;
  /** Ancho visible aproximado, para elegir el tamaño del póster. */
  sizes?: string;
  className?: string;
};

/**
 * Video de obra con carga bajo demanda: muestra el póster y solo descarga
 * el video cuando el visitante pulsa reproducir.
 */
export function ProjectVideo({
  src1080,
  src720,
  poster,
  blurDataURL,
  title,
  caption,
  aspect = "video",
  sound = false,
  sizes = "(min-width: 1024px) 58vw, 100vw",
  className,
}: ProjectVideoProps) {
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border border-white/10 bg-navy-950",
          aspect === "portrait" ? "aspect-[9/16]" : "aspect-video",
        )}
      >
        {started ? (
          <video
            ref={ref}
            className="size-full object-cover"
            controls
            autoPlay
            muted={!sound}
            playsInline
            poster={poster}
            aria-label={title}
          >
            <source src={src720} type="video/mp4" media="(max-width: 767px)" />
            <source src={src1080} type="video/mp4" />
          </video>
        ) : (
          <button
            type="button"
            onClick={() => setStarted(true)}
            className="group absolute inset-0 flex items-center justify-center"
            aria-label={`Reproducir video: ${title}`}
          >
            <Image
              src={poster}
              alt=""
              fill
              placeholder="blur"
              blurDataURL={blurDataURL}
              sizes={sizes}
              className="object-cover transition-transform duration-700 ease-out-quart group-hover:scale-[1.03]"
            />
            <span aria-hidden className="absolute inset-0 bg-navy-950/35 transition-colors group-hover:bg-navy-950/20" />
            <span className="relative flex size-20 items-center justify-center rounded-full bg-sun-500 text-navy-950 shadow-[0_0_0_10px_rgb(245_166_35/0.25)] transition-transform duration-300 ease-out-quart group-hover:scale-110">
              <PlayIcon className="size-8 translate-x-0.5 fill-current" aria-hidden />
            </span>
            <span className="absolute right-4 bottom-4 left-4 truncate rounded-full bg-navy-950/75 px-3 py-1.5 text-left text-sm font-medium text-white sm:right-auto">
              {title}
            </span>
          </button>
        )}
      </div>
      {caption && <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>}
    </figure>
  );
}
