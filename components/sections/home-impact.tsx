import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import { CountUp } from "@/components/motion/count-up";
import { CmsPhoto } from "@/components/media/cms-photo";
import { Container } from "@/components/primitives/container";
import { formatPower, projectIndicators, statusLabel } from "@/lib/projects";
import { getProjects } from "@/lib/server/public-projects";
import { currentProject } from "@/lib/server/site-collections";
import type { PublicData } from "@/lib/server/site-content";
import { cn } from "@/lib/utils";

/**
 * Impacto en formato bento: fotos reales + cifras del portafolio.
 * El total, los estados y las potencias se actualizan con los proyectos publicados.
 * La suma de potencias no se muestra: falta que la empresa apruebe la regla (plan, D5).
 */
export async function HomeImpact({ content }: { content: PublicData["pagina_inicio"]["impacto"] }) {
  const projects = await getProjects();
  const { total } = projectIndicators(projects);
  const { principal, portafolio, secundario, vida_util: life, clientes } = content;
  const main = await currentProject(principal.proyecto);
  const second = await currentProject(secundario.proyecto);

  return (
    <section id="impacto" aria-labelledby="impacto-title" className="relative isolate bg-navy-950 py-20 text-white sm:py-28">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells opacity-60" />
      <Container size="wide">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="impacto-title" className="max-w-3xl text-headline">
            {content.titulo}
          </h2>
          <p className="max-w-md text-lead text-white/65">
            {content.texto}
          </p>
        </div>

        <div className="mt-12 grid auto-rows-[minmax(13rem,auto)] gap-4 md:grid-cols-6 lg:mt-16 lg:grid-cols-12">
          {/* Foto grande. Si el proyecto no está publicado, el recuadro no aparece. */}
          {main && <Tile className="group md:col-span-6 lg:col-span-7 lg:row-span-2" href={`/proyectos/${main.slug}`}>
            <CmsPhoto
              photo={principal.foto}
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="object-cover transition-transform duration-700 ease-out-quart group-hover:scale-[1.04]"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950 via-navy-950/30 to-transparent" />
            <div className="relative mt-auto p-7 sm:p-9">
              <p className="text-sm text-white/70">{principal.etiqueta} · {statusLabel[main.status]}</p>
              <p className="mt-2 flex items-baseline gap-2">
                <CountUp
                  value={main.power}
                  className="font-heading text-[clamp(3.5rem,2rem+5vw,6.5rem)] leading-none font-extrabold tracking-[-0.04em] text-sun-500 [font-stretch:115%]"
                />
                <span className="font-mono text-xl text-white/80">{formatPower(main).unit}</span>
              </p>
              <p className="mt-3 font-heading text-2xl font-bold">{main.name}</p>
            </div>
          </Tile>}

          {/* Portafolio */}
          <Tile className="justify-between bg-sun-500 p-7 text-navy-950 md:col-span-3 lg:col-span-5">
            <p className="text-sm font-semibold">{portafolio.titulo}</p>
            <div className="flex items-end justify-between gap-4">
              <CountUp
                value={total}
                className="font-heading text-[clamp(4rem,2.5rem+5vw,7rem)] leading-none font-extrabold tracking-[-0.04em] [font-stretch:115%]"
              />
              <p className="max-w-[14rem] pb-2 text-sm leading-snug font-medium">
                {portafolio.texto}
              </p>
            </div>
          </Tile>

          {/* La unidad se elige en el CMS. La de Maní está por confirmar: su ficha dice kW (plan, D5). */}
          {second && <Tile className="group md:col-span-3 lg:col-span-5" href={`/proyectos/${second.slug}`}>
            <CmsPhoto
              photo={secundario.foto}
              sizes="(min-width: 1024px) 42vw, 50vw"
              className="object-cover opacity-70 transition-[transform,opacity] duration-700 ease-out-quart group-hover:scale-[1.04] group-hover:opacity-90"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950/95 to-navy-950/10" />
            <div className="relative mt-auto p-7">
              <p className="text-sm text-white/70">{second.name} · {statusLabel[second.status]}</p>
              <p className="mt-1 flex items-baseline gap-2">
                <CountUp
                  value={second.power / 1000}
                  className="font-heading text-6xl leading-none font-extrabold tracking-[-0.04em] text-white [font-stretch:115%]"
                />
                <span className="font-mono text-lg text-sun-500">{secundario.unidad}</span>
              </p>
            </div>
          </Tile>}

          {/* Vida útil */}
          <Tile className="justify-between border border-white/10 bg-navy-900 p-7 md:col-span-2 lg:col-span-4">
            <p className="text-sm text-white/65">{life.titulo}</p>
            <div>
              <p className="flex items-baseline gap-2">
                <CountUp
                  value={life.anios ?? 0}
                  className="font-heading text-7xl text-sun-500 leading-none font-extrabold tracking-[-0.04em] [font-stretch:115%]"
                />
                <span className="font-heading text-2xl font-bold">años</span>
              </p>
              <p className="mt-3 text-sm text-white/65">{life.texto}</p>
            </div>
          </Tile>

          {/* Foto rural */}
          <Tile className="md:col-span-2 lg:col-span-4">
            <CmsPhoto
              photo={clientes.foto}
              sizes="(min-width: 1024px) 33vw, 50vw"
              className="object-cover"
            />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-navy-950/90 to-transparent" />
            <p className="relative mt-auto p-7 font-heading text-xl font-bold">{clientes.texto}</p>
          </Tile>

          {/* CTA calculadora */}
          <Tile
            href="#calculadora"
            className="group justify-between border border-sun-500/40 bg-[radial-gradient(120%_120%_at_100%_0%,rgb(245_166_35/0.25),transparent_60%)] p-7 md:col-span-2 lg:col-span-4"
          >
            <p className="text-sm text-sun-300">Calculadora</p>
            <div className="flex items-end justify-between gap-4">
              <p className="font-heading text-2xl leading-tight font-bold">{content.calculadora}</p>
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
