import Link from "next/link";

import { MediaSlot } from "@/components/media/media-slot";
import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { hero } from "@/content/home";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";

// Entrada orquestada con CSS (sin JS): un solo momento de movimiento al cargar.
const enter =
  "animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-700 ease-out-quart motion-reduce:animate-none";

export function HomeHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden bg-navy-900 text-white"
    >
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 -z-10 w-2/3 bg-[radial-gradient(60%_60%_at_70%_30%,rgb(245_166_35/0.14),transparent_70%)]"
      />

      <Container size="wide" className="pt-14 pb-10 sm:pt-20 lg:pt-24">
        <div className="grid items-end gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7 xl:col-span-7">
            <p className={cn("text-eyebrow text-sun-500", enter)}>{hero.kicker}</p>
            <h1 id="hero-title" className={cn("mt-5 text-display", enter, "delay-100")}>
              {hero.title}
            </h1>
            <p className={cn("mt-8 max-w-xl text-lead text-white/75", enter, "delay-200")}>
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

          <div className={cn("lg:col-span-5", enter, "delay-300")}>
            <MediaSlot
              label="Video de obra: se integra en el Hito 4"
              className="aspect-[4/3] lg:aspect-[4/5]"
            />
          </div>
        </div>

        {/* Alcance de punta a punta (brochure): una secuencia real */}
        <ol
          aria-label="Alcance de nuestros proyectos"
          className="mt-16 grid grid-cols-2 border-t border-white/15 sm:grid-cols-4 lg:mt-20"
        >
          {hero.pillars.map((pillar, i) => (
            <li
              key={pillar}
              className={cn(
                "relative py-5 pr-4 text-[0.9375rem] font-medium text-white/85 sm:py-6",
                "before:absolute before:-top-[3px] before:left-0 before:size-[5px] before:rounded-full before:bg-sun-500",
                i > 0 && "sm:pl-6 sm:before:left-6",
                i === 2 && "max-sm:border-t max-sm:border-white/10",
                i === 3 && "max-sm:border-t max-sm:border-white/10",
              )}
            >
              {pillar}
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
