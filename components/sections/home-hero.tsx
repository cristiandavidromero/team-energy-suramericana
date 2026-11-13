import Image from "next/image";
import Link from "next/link";

import { HeroVideo } from "@/components/media/hero-video";
import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { hero } from "@/content/home";
import { heroVideo } from "@/content/media";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";

// Entrada orquestada con CSS (sin JS): un solo momento de movimiento al cargar.
const enter =
  "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-700 ease-out-quart motion-reduce:animate-none";

export function HomeHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-navy-950 text-white sm:min-h-[calc(100svh-4.5rem)]"
    >
      {/* Video de obra real: GD1 Tauramena */}
      <Image
        src={heroVideo.poster}
        alt=""
        aria-hidden
        fill
        priority
        sizes="100vw"
        placeholder="blur"
        blurDataURL={heroVideo.blurDataURL}
        className="-z-20 object-cover"
      />
      <HeroVideo
        src1080={heroVideo.src1080}
        src720={heroVideo.src720}
        poster={heroVideo.poster}
        className="absolute inset-0 -z-20 size-full object-cover"
      />
      {/* Velo navy para legibilidad */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(7_21_53/0.92)_0%,rgb(7_21_53/0.75)_45%,rgb(7_21_53/0.25)_100%)] max-lg:bg-[linear-gradient(180deg,rgb(7_21_53/0.55)_0%,rgb(7_21_53/0.85)_60%,rgb(7_21_53/0.95)_100%)]"
      />

      <Container size="wide" className="flex flex-1 flex-col justify-end pt-24 pb-10 sm:pt-32">
        <div className="max-w-3xl">
          <p className={cn("text-eyebrow text-sun-500", enter)}>{hero.kicker}</p>
          <h1 id="hero-title" className={cn("mt-5 text-display", enter, "delay-100")}>
            {hero.title}
          </h1>
          <p className={cn("mt-8 max-w-xl text-lead text-white/80", enter, "delay-200")}>
            {hero.lead}
          </p>
          <div className={cn("mt-10 flex flex-col gap-3 sm:flex-row", enter, "delay-300")}>
            <Link href={site.cta.href} className={buttonVariants({ size: "lg" })}>
              {site.cta.longLabel}
            </Link>
            <Link href="/proyectos" className={buttonVariants({ variant: "inverse", size: "lg" })}>
              Ver proyectos
            </Link>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-6 lg:mt-24 lg:flex-row lg:items-end lg:justify-between">
          {/* Alcance de punta a punta (brochure): una secuencia real */}
          <ol
            aria-label="Alcance de nuestros proyectos"
            className="grid flex-1 grid-cols-2 border-t border-white/20 sm:grid-cols-4 lg:max-w-3xl"
          >
            {hero.pillars.map((pillar, i) => (
              <li
                key={pillar}
                className={cn(
                  "relative py-4 pr-4 text-[0.9375rem] font-medium text-white/90 sm:py-5",
                  "before:absolute before:-top-[3px] before:left-0 before:size-[5px] before:rounded-full before:bg-sun-500",
                  i > 0 && "sm:pl-6 sm:before:left-6",
                  i >= 2 && "max-sm:border-t max-sm:border-white/10",
                )}
              >
                {pillar}
              </li>
            ))}
          </ol>
          <Link
            href={`/proyectos/${heroVideo.projectSlug}`}
            className="self-start text-sm text-white/70 underline-offset-4 hover:text-white hover:underline lg:self-end"
          >
            En video: {heroVideo.caption}, 1.000&nbsp;kW
          </Link>
        </div>
      </Container>
    </section>
  );
}
