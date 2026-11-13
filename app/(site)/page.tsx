import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";

import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";

// Portada provisional del Hito 1 (muestra tokens, tipografía y CTAs).
// Se reemplaza por las secciones completas en el Hito 2.
export default function HomePage() {
  return (
    <section className="relative isolate overflow-hidden bg-navy-900 text-white">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
      <div
        aria-hidden
        className="absolute -top-40 -right-40 -z-10 size-[36rem] rounded-full bg-sun-500/15 blur-3xl"
      />
      <Container size="wide" className="flex min-h-[78svh] flex-col justify-center py-24">
        <p className="text-eyebrow text-sun-500">
          Energía solar fotovoltaica · Yopal, Casanare
        </p>
        <h1 className="mt-6 max-w-5xl text-display">
          Más control sobre la energía de su empresa.
        </h1>
        <p className="mt-8 max-w-2xl text-lead text-white/75">
          Ingeniería, suministro, instalación y puesta en marcha de sistemas solares para
          empresas, fincas e industrias.
        </p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href={site.cta.href} className={buttonVariants({ size: "lg" })}>
            {site.cta.longLabel}
            <ArrowRightIcon data-icon="inline-end" />
          </Link>
          <Link href="/proyectos" className={buttonVariants({ variant: "inverse", size: "lg" })}>
            Ver proyectos
          </Link>
        </div>
      </Container>
    </section>
  );
}
