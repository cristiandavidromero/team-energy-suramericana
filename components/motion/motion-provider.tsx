"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";

/** Carga diferida de Motion y respeto de `prefers-reduced-motion`. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
