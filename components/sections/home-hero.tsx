import Image from "next/image";
import Link from "next/link";
import { ArrowDownIcon } from "lucide-react";

import { HeroVideo } from "@/components/media/hero-video";
import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";
import type { PublicData } from "@/lib/server/site-content";
import { cn } from "@/lib/utils";

import { ProjectTicker } from "./project-ticker";

const enter =
  "animate-in fade-in slide-in-from-bottom-4 fill-mode-both duration-1000 ease-out-quart motion-reduce:animate-none";

export function HomeHero({ content }: { content: PublicData["pagina_inicio"]["portada"] }) {
  const { lineas, video } = content;

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[min(calc(100svh-4rem),64rem)] flex-col overflow-hidden bg-navy-950 text-white sm:min-h-[min(calc(100svh-4.5rem),64rem)]"
    >
      {/* Video de la empresa: amanecer, paneles y vistas aéreas */}
      {video && (
        <>
          <Image
            src={video.poster}
            alt=""
            aria-hidden
            fill
            priority
            sizes="100vw"
            placeholder="blur"
            blurDataURL={video.blurDataURL}
            className="-z-20 object-cover"
          />
          <HeroVideo
            src1080={video.src1080}
            src720={video.src720}
            className="absolute inset-0 -z-20 size-full object-cover"
          />
        </>
      )}
      {/* Velo: navy denso a la izquierda, luz de sol arriba a la derecha */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(7_21_53/0.94)_0%,rgb(7_21_53/0.72)_42%,rgb(7_21_53/0.15)_100%)] max-lg:bg-[linear-gradient(180deg,rgb(7_21_53/0.5)_0%,rgb(7_21_53/0.86)_55%,rgb(7_21_53/0.97)_100%)]"
      />
      <div
        aria-hidden
        className="absolute -top-1/3 right-[-10%] -z-10 size-[70vmax] rounded-full bg-[radial-gradient(closest-side,rgb(245_166_35/0.22),transparent_70%)] mix-blend-screen"
      />
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells opacity-40" />

      <Container size="wide" className="flex flex-1 flex-col justify-end pt-24 pb-12 sm:pt-32 lg:pb-16">
        <div className="max-w-[74rem]">
          <p className={cn("flex items-center gap-3 text-eyebrow text-sun-500", enter)}>
            <span aria-hidden className="relative flex size-2">
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-sun-500" />
              <span className="relative size-2 rounded-full bg-sun-500" />
            </span>
            {content.etiqueta}
          </p>

          <h1
            id="hero-title"
            aria-label={lineas.join(" ")}
            className="mt-6 font-heading text-[clamp(3rem,1.4rem+6.4vw,7.5rem)] leading-[0.92] font-extrabold tracking-[-0.035em] [font-stretch:115%]"
          >
            {lineas.map((line, i) => {
              const last = i === lineas.length - 1;
              return (
                <span key={i} aria-hidden className="line-mask">
                  <span className="line-rise" style={{ "--i": i } as React.CSSProperties}>
                    {last ? line.replace(/\.$/, "") : line}
                    {last && <span className="text-sun-500">.</span>}
                  </span>
                </span>
              );
            })}
          </h1>

          <p className={cn("mt-8 max-w-xl text-lead text-white/80", enter, "delay-500")}>{content.texto}</p>

          <div className={cn("mt-10 flex flex-col gap-3 sm:flex-row sm:items-center", enter, "delay-700")}>
            <Link
              href={site.cta.href}
              className={buttonVariants({ size: "lg", className: "h-14 px-7 text-base" })}
            >
              {site.cta.longLabel}
            </Link>
            <Link
              href="/#calculadora"
              className={buttonVariants({ variant: "inverse", size: "lg", className: "h-14 px-7 text-base" })}
            >
              Calcular mi ahorro
            </Link>
          </div>
        </div>

        <div className={cn("mt-16 flex items-center gap-10 lg:mt-20", enter, "delay-1000")}>
          <ol aria-label="Alcance de nuestros proyectos" className="hidden gap-8 text-sm text-white/70 md:flex">
            {content.etapas.map((stage, i) => (
              <li key={i} className="flex items-center gap-3">
                <span className="font-mono text-xs text-sun-500" aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                {stage}
              </li>
            ))}
          </ol>
          <div className="flex items-center gap-5">
            <a
              href="#impacto"
              aria-label="Ir a la siguiente sección"
              className="hidden size-11 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-sun-500 hover:text-sun-500 sm:inline-flex"
            >
              <ArrowDownIcon className="size-4 motion-safe:animate-bounce" aria-hidden />
            </a>
          </div>
        </div>
      </Container>

      <ProjectTicker />
    </section>
  );
}
