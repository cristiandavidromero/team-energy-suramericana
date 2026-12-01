"use client";

import { useRef } from "react";
import { m, useScroll, useSpring } from "motion/react";


type Step = { title: string; text: string };

/**
 * Línea de proceso que se "energiza" (se llena en ámbar) con el scroll.
 * Es el único movimiento ligado al scroll en el Inicio.
 */
export function ProcessTimeline({ steps }: { steps: readonly Step[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 60%", "end 60%"],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.4 });

  return (
    <ol ref={ref} className="relative flex flex-col">
      {/* Conductor base y conductor energizado */}
      <span aria-hidden className="absolute top-3 bottom-3 left-[1.1875rem] w-px bg-border" />
      <m.span
        aria-hidden
        style={{ scaleY }}
        className="absolute top-3 bottom-3 left-[1.125rem] w-[3px] origin-top rounded-full bg-sun-500 shadow-[0_0_12px_var(--color-sun-500)]"
      />

      {steps.map((step, index) => (
        <li key={step.title} className="relative grid grid-cols-[2.5rem_1fr] gap-x-6 pb-10 last:pb-0">
          <span
            aria-hidden
            className="relative z-10 flex size-10 items-center justify-center rounded-full border border-input bg-background font-mono text-sm font-medium text-muted-foreground"
          >
            {String(index + 1).padStart(2, "0")}
            {/* Estado "energizado": solo se anima la opacidad */}
            <m.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ margin: "0px 0px -40% 0px", once: true }}
              transition={{ duration: 0.3 }}
              className="absolute -inset-px flex items-center justify-center rounded-full bg-sun-500 text-navy-900"
            >
              {String(index + 1).padStart(2, "0")}
            </m.span>
          </span>
          <div className="pt-1.5">
            <h3 className="text-title">{step.title}</h3>
            <p className="mt-2 max-w-md text-[1.0625rem] leading-relaxed text-muted-foreground">
              {step.text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
