"use client";

import { useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type Segment = {
  title: string;
  text: string;
  image: { src: string; alt: string; blurDataURL: string };
  bullets: string[];
};

/**
 * Segmentos con pestañas numeradas (patrón ARIA tabs) y foto grande.
 * Flechas izquierda/derecha cambian de pestaña.
 */
export function HomeSegments({ segments }: { segments: Segment[] }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + segments.length) % segments.length;
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div role="tablist" aria-label="Tipo de cliente" className="flex gap-2 overflow-x-auto lg:col-span-4 lg:flex-col lg:gap-0">
        {segments.map((s, i) => (
          <button
            key={s.title}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            id={`${base}-tab-${i}`}
            role="tab"
            type="button"
            aria-selected={active === i}
            aria-controls={`${base}-panel-${i}`}
            tabIndex={active === i ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              "group flex shrink-0 items-baseline gap-4 rounded-full border px-5 py-3 text-left transition-colors lg:rounded-none lg:border-0 lg:border-t lg:px-0 lg:py-6",
              active === i
                ? "border-sun-500 bg-sun-500 text-navy-950 lg:border-sun-500 lg:bg-transparent lg:text-white"
                : "border-white/15 text-white/55 hover:text-white lg:border-white/10",
            )}
          >
            <span className={cn("font-mono text-sm", active === i ? "lg:text-sun-500" : "")}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <span className="font-heading text-lg font-bold lg:text-[clamp(1.75rem,1.2rem+1.6vw,2.75rem)] lg:leading-none lg:tracking-tight">
              {s.title}
            </span>
          </button>
        ))}
      </div>

      <div className="lg:col-span-8">
        {segments.map((s, i) => (
          <div
            key={s.title}
            id={`${base}-panel-${i}`}
            role="tabpanel"
            aria-labelledby={`${base}-tab-${i}`}
            hidden={active !== i}
            className="grid gap-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500 md:grid-cols-[1.3fr_1fr]"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-3xl md:aspect-auto md:min-h-[26rem]">
              <Image
                src={s.image.src}
                alt={s.image.alt}
                fill
                placeholder="blur"
                blurDataURL={s.image.blurDataURL}
                sizes="(min-width: 1024px) 40vw, 100vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between gap-8 rounded-3xl border border-white/10 bg-card p-7">
              <div>
                <p className="text-lead text-white/85">{s.text}</p>
                <ul className="mt-6 flex flex-col gap-3 text-sm text-muted-foreground">
                  {s.bullets.map((b) => (
                    <li key={b} className="flex gap-3">
                      <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-sun-500" />
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/soluciones"
                className="group/link inline-flex items-center gap-2 font-semibold text-sun-500 underline-offset-4 hover:underline"
              >
                Ver soluciones
                <ArrowUpRightIcon
                  aria-hidden
                  className="size-4 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
