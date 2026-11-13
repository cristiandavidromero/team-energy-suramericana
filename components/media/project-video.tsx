"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { PlayIcon } from "lucide-react";

type ProjectVideoProps = {
  src1080: string;
  src720: string;
  poster: string;
  blurDataURL: string;
  title: string;
  caption: string;
};

/**
 * Video de obra con carga bajo demanda: muestra el póster y solo descarga
 * el video cuando el visitante pulsa reproducir.
 */
export function ProjectVideo({ src1080, src720, poster, blurDataURL, title, caption }: ProjectVideoProps) {
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  return (
    <figure className="flex flex-col gap-3">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-navy-950">
        {started ? (
          <video
            ref={ref}
            className="size-full object-cover"
            controls
            autoPlay
            muted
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
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover transition-transform duration-700 ease-out-quart group-hover:scale-[1.03]"
            />
            <span aria-hidden className="absolute inset-0 bg-navy-950/35 transition-colors group-hover:bg-navy-950/20" />
            <span className="relative flex size-20 items-center justify-center rounded-full bg-sun-500 text-navy-950 shadow-[0_0_0_10px_rgb(245_166_35/0.25)] transition-transform duration-300 ease-out-quart group-hover:scale-110">
              <PlayIcon className="size-8 translate-x-0.5 fill-current" aria-hidden />
            </span>
            <span className="absolute bottom-4 left-4 rounded-full bg-navy-950/75 px-3 py-1.5 text-sm font-medium text-white">
              {title}
            </span>
          </button>
        )}
      </div>
      <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}
