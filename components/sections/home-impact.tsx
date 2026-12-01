import Image from "next/image";
import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import { CountUp } from "@/components/motion/count-up";
import { Container } from "@/components/primitives/container";
import { img } from "@/content/media";
import { formatPower, projectIndicators, statusLabel } from "@/lib/projects";
import { getProjects } from "@/lib/server/public-projects";
import { cn } from "@/lib/utils";

/**
 * Impacto en formato bento: fotos reales + cifras del portafolio.
 * El total, los estados y las potencias se actualizan con los proyectos publicados.
 * La suma de potencias no se muestra: falta que la empresa apruebe la regla (plan, D5).
 */
export async function HomeImpact() {
  const projects = await getProjects();
  const { total } = projectIndicators(projects);
  const tauramena = projects.find((project) => project.slug === "gd1-tauramena");
  const mani = projects.find((project) => project.slug === "gd-bess-mani");
  const park = img("tauramena-filas");
  const render = img("mani-completo");
  const rural = img("obra-rural");

  return (
    <section id="impacto" aria-labelledby="impacto-title" className="relative isolate bg-navy-950 py-20 text-white sm:py-28">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells opacity-60" />
      <Container size="wide">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="impacto-title" className="max-w-3xl text-headline">
            Energía que ya está generando en los Llanos.
          </h2>
          <p className="max-w-md text-lead text-white/65">
            Del diseño de 6 MWp a la puesta en marcha de 990&nbsp;kW: ingeniería propia, de Casanare para Colombia.
          </p>
        </div>

        <div className="mt-12 grid auto-rows-[minmax(13rem,auto)] gap-4 md:grid-cols-6 lg:mt-16 lg:grid-cols-12">
          {/* Foto grande: GD1 Tauramena. Si no está publicado, no aparece. */}
          {tauramena && <Tile className="group md:col-span-6 lg:col-span-7 lg:row-span-2" href="/proyectos/gd1-tauramena">
            <Image
              src={park.src}
              alt={park.alt}
              fill
              placeholder="blur"
              blurDataURL={park.blurDataURL}
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover transition-transform duration-700 ease-out-quart group-hover:scale-[1.04]"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/30 to-transparent" />
            <div className="relative mt-auto p-7 sm:p-9">
              <p className="text-sm text-white/70">Generador distribuido · {statusLabel[tauramena.status]}</p>
              <p className="mt-2 flex items-baseline gap-2">
                <CountUp
                  value={tauramena.power}
                  className="font-heading text-[clamp(3.5rem,2rem+5vw,6.5rem)] leading-none font-extrabold tracking-[-0.04em] text-sun-500 [font-stretch:115%]"
                />
                <span className="font-mono text-xl text-white/80">{formatPower(tauramena).unit}</span>
              </p>
              <p className="mt-3 font-heading text-2xl font-bold">{tauramena.name}</p>
            </div>
          </Tile>}

          {/* Portafolio */}
          <Tile className="justify-between bg-sun-500 p-7 text-navy-950 md:col-span-3 lg:col-span-5">
            <p className="text-sm font-semibold">Proyectos en el portafolio</p>
            <div className="flex items-end justify-between gap-4">
              <CountUp
                value={total}
                className="font-heading text-[clamp(4rem,2.5rem+5vw,7rem)] leading-none font-extrabold tracking-[-0.04em] [font-stretch:115%]"
              />
              <p className="max-w-[14rem] pb-2 text-sm leading-snug font-medium">
                Hoteles, colegios, alcaldías, empresas y parques de generación distribuida.
              </p>
            </div>
          </Tile>

          {/* Maní: render. La unidad MWp está por confirmar: su ficha dice kW (plan, D5). */}
          {mani && <Tile className="group md:col-span-3 lg:col-span-5" href="/proyectos/gd-bess-mani">
            <Image
              src={render.src}
              alt={render.alt}
              fill
              placeholder="blur"
              blurDataURL={render.blurDataURL}
              sizes="(min-width: 1024px) 42vw, 50vw"
              className="object-cover opacity-70 transition-[transform,opacity] duration-700 ease-out-quart group-hover:scale-[1.04] group-hover:opacity-90"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950/95 to-navy-950/10" />
            <div className="relative mt-auto p-7">
              <p className="text-sm text-white/70">{mani.name} · {statusLabel[mani.status]}</p>
              <p className="mt-1 flex items-baseline gap-2">
                <CountUp
                  value={mani.power / 1000}
                  className="font-heading text-6xl leading-none font-extrabold tracking-[-0.04em] text-white [font-stretch:115%]"
                />
                <span className="font-mono text-lg text-sun-500">MWp</span>
              </p>
            </div>
          </Tile>}

          {/* Vida útil (dato de la empresa, diciembre de 2026) */}
          <Tile className="justify-between border border-white/10 bg-navy-900 p-7 md:col-span-2 lg:col-span-4">
            <p className="text-sm text-white/65">Vida útil mínima de un sistema solar</p>
            <div>
              <p className="flex items-baseline gap-2">
                <CountUp
                  value={25}
                  className="font-heading text-7xl text-sun-500 leading-none font-extrabold tracking-[-0.04em] [font-stretch:115%]"
                />
                <span className="font-heading text-2xl font-bold">años</span>
              </p>
              <p className="mt-3 text-sm text-white/65">Retorno de inversión en el corto plazo.</p>
            </div>
          </Tile>

          {/* Foto rural */}
          <Tile className="md:col-span-2 lg:col-span-4">
            <Image
              src={rural.src}
              alt={rural.alt}
              fill
              placeholder="blur"
              blurDataURL={rural.blurDataURL}
              sizes="(min-width: 1024px) 33vw, 50vw"
              className="object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950/90 to-transparent" />
            <p className="relative mt-auto p-7 font-heading text-xl font-bold">Empresas, fincas e industrias</p>
          </Tile>

          {/* CTA calculadora */}
          <Tile
            href="#calculadora"
            className="group justify-between border border-sun-500/40 bg-[radial-gradient(120%_120%_at_100%_0%,rgb(245_166_35/0.25),transparent_60%)] p-7 md:col-span-2 lg:col-span-4"
          >
            <p className="text-sm text-sun-300">Calculadora</p>
            <div className="flex items-end justify-between gap-4">
              <p className="font-heading text-2xl leading-tight font-bold">¿Cuánto podría ahorrar su empresa?</p>
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-sun-500 text-navy-950 transition-transform duration-300 ease-out-quart group-hover:-rotate-45">
                <ArrowUpRightIcon className="size-5" aria-hidden />
              </span>
            </div>
          </Tile>
        </div>
      </Container>
    </section>
  );
}

function Tile({
  href,
  className,
  children,
}: {
  href?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const base = cn("relative isolate flex min-h-[13rem] flex-col overflow-hidden rounded-2xl", className);
  if (!href) return <div className={base}>{children}</div>;
  return (
    <Link
      href={href}
      className={cn(base, "outline-offset-4 transition-shadow hover:shadow-[0_30px_60px_-30px_rgb(245_166_35/0.35)]")}
    >
      {children}
    </Link>
  );
}
