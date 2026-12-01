"use client";

import { LazyMotion, MotionConfig } from "motion/react";

// Las funciones de animación se descargan después del primer pintado.
const loadFeatures = () => import("@/lib/motion-features").then((mod) => mod.default);

/** Carga diferida de Motion y respeto de `prefers-reduced-motion`. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
