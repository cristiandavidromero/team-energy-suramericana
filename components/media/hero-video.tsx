"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";

type HeroVideoProps = {
  src1080: string;
  src720: string;
  poster: string;
  className?: string;
};

/**
 * Video de fondo decorativo: sin audio, en bucle y con botón de pausa.
 * Con `prefers-reduced-motion` no se reproduce (queda el póster).
 */
export function HeroVideo({ src1080, src720, poster, className }: HeroVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) {
      video.pause();
      return;
    }
    video.play().catch(() => setPlaying(false));
  }, []);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  }

  return (
    <>
      <video
        ref={ref}
        className={className}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={src720} type="video/mp4" media="(max-width: 767px)" />
        <source src={src1080} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pausar video de fondo" : "Reproducir video de fondo"}
        className="absolute top-4 right-5 z-10 inline-flex size-10 items-center justify-center rounded-full border border-white/25 bg-navy-950/50 text-white backdrop-blur-sm transition-colors hover:bg-navy-950/80 sm:right-8 lg:right-12"
      >
        {playing ? <PauseIcon className="size-4" aria-hidden /> : <PlayIcon className="size-4" aria-hidden />}
      </button>
    </>
  );
}
