"use client";

import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";

type HeroVideoProps = {
  src1080: string;
  src720: string;
  className?: string;
};

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

/**
 * Video de fondo decorativo: sin audio, en bucle y con botón de pausa.
 * - El póster es la imagen optimizada que está debajo (next/image con prioridad),
 *   así el LCP no depende del video.
 * - El video empieza a descargarse cuando la página terminó de cargar.
 * - No se reproduce con `prefers-reduced-motion`, ahorro de datos ni conexiones 2G.
 */
export function HeroVideo({ src1080, src720, className }: HeroVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const connection = (navigator as Navigator & { connection?: NetworkInformation }).connection;
    const slow = connection?.saveData || /2g/.test(connection?.effectiveType ?? "");
    if (reduce || slow) return;

    const start = () => setEnabled(true);
    if (document.readyState === "complete") {
      const id = window.setTimeout(start, 300);
      return () => window.clearTimeout(id);
    }
    window.addEventListener("load", start, { once: true });
    return () => window.removeEventListener("load", start);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    ref.current?.play().catch(() => setPlaying(false));
  }, [enabled]);

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  }

  if (!enabled) return null;

  return (
    <>
      <video
        ref={ref}
        className={className}
        muted
        loop
        playsInline
        preload="auto"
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
