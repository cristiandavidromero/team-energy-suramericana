"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "motion/react";

type CountUpProps = {
  value: number;
  /** Decimales a mostrar. */
  decimals?: number;
  className?: string;
  duration?: number;
};

const formatter = (decimals: number) =>
  new Intl.NumberFormat("es-CO", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/**
 * Número que cuenta hacia su valor una sola vez al entrar en pantalla.
 * El HTML del servidor ya trae el valor final (SEO, sin JS, reduced motion).
 */
export function CountUp({ value, decimals = 0, className, duration = 1.6 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const armed = useRef(false);
  const fmt = formatter(decimals);

  // Solo se "arma" si el número aún no se ve al cargar (evita parpadeos).
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const below = el.getBoundingClientRect().top > window.innerHeight;
    if (below) {
      armed.current = true;
      setDisplay(0);
    }
  }, [reduce]);

  useEffect(() => {
    if (!inView || !armed.current) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [inView, value, duration]);

  return (
    <span ref={ref} className={className} data-numeric>
      <span aria-hidden>{fmt.format(display)}</span>
      <span className="sr-only">{fmt.format(value)}</span>
    </span>
  );
}
