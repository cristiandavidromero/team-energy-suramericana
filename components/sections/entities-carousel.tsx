import Image from "next/image";

import { Container } from "@/components/primitives/container";
import type { PublicData } from "@/lib/server/site-content";
import { cn } from "@/lib/utils";

/**
 * Carrusel continuo de logos de entidades (monocromo blanco sobre oscuro).
 * Se pausa con el mouse o el foco; con reduced motion queda como cuadrícula.
 */
export function EntitiesCarousel({ content, className }: { content: PublicData["entidades"]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center motion-reduce:flex-wrap motion-reduce:justify-center">
      {content.lista.map(({ nombre, logo }) => (
        <li key={nombre} className="flex h-24 w-[13rem] shrink-0 items-center justify-center px-8 sm:w-[15rem]">
          {logo && (
            <Image
              src={logo.src}
              alt={hidden ? "" : nombre}
              width={logo.width}
              height={logo.height}
              sizes="200px"
              className="max-h-12 w-auto object-contain opacity-60 brightness-0 invert transition-opacity duration-300 hover:opacity-100 sm:max-h-14"
            />
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <section aria-labelledby="entidades" className={cn("border-y border-white/10 bg-background py-14 sm:py-16", className)}>
      <Container size="wide" className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="entidades" className="max-w-xl font-heading text-xl leading-tight font-bold sm:text-2xl">
          {content.titulo}
        </h2>
        <p className="max-w-md text-sm text-muted-foreground">{content.texto}</p>
      </Container>

      <div className="group/logos relative mt-10 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
        <div className="flex w-max animate-marquee [--marquee-duration:45s] group-hover/logos:[animation-play-state:paused] motion-reduce:w-full motion-reduce:justify-center">
          {row(false)}
          <span className="contents motion-reduce:hidden">{row(true)}</span>
        </div>
      </div>
    </section>
  );
}
