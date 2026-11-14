"use client";

import { useEffect, useRef, useState } from "react";

type HeroVideoProps = {
  src1080: string;
  src720: string;
  className?: string;
};

type NetworkInformation = { saveData?: boolean; effectiveType?: string };

/**
 * Video de fondo decorativo: sin audio y en bucle. Sin botón de pausa, por
 * decisión del cliente.
 * - El póster es la imagen optimizada que está debajo (next/image con prioridad),
 *   así el LCP no depende del video.
 * - El video empieza a descargarse cuando la página terminó de cargar.
 * - No se reproduce con `prefers-reduced-motion`, ahorro de datos ni conexiones 2G.
 */
export function HeroVideo({ src1080, src720, className }: HeroVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);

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
    ref.current?.play().catch(() => {});
  }, [enabled]);

  if (!enabled) return null;

  return (
    <video
      ref={ref}
      className={className}
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      tabIndex={-1}
    >
      <source src={src720} type="video/mp4" media="(max-width: 767px)" />
      <source src={src1080} type="video/mp4" />
    </video>
  );
}
