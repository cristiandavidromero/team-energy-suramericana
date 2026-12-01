import Link from "next/link";

import { CmsPhoto } from "@/components/media/cms-photo";
import { Section } from "@/components/primitives/section";
import { currentProject, getTestimonials } from "@/lib/server/site-collections";
import type { PublicData } from "@/lib/server/site-content";

/** Testimonios publicados. Sin ellos, la sección no aparece. */
export async function HomeTestimonials() {
  const testimonials = await getTestimonials();
  return testimonials.length > 0 ? <Testimonials items={testimonials.map(({ data }) => data)} /> : null;
}

/** La usan el sitio y la vista previa del CMS. */
export function Testimonials({ items }: { items: PublicData["testimonio"][] }) {
  return (
    <Section aria-labelledby="testimonios">
      <h2 id="testimonios" className="text-headline">
        Lo que dicen nuestros clientes
      </h2>
      <ul className="mt-12 divide-y divide-border border-y border-border lg:mt-16">
        {items.map((item, i) => (
          <li key={i}>
            <Testimonial item={item} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

async function Testimonial({ item }: { item: PublicData["testimonio"] }) {
  const project = await currentProject(item.proyecto);

  return (
    <figure className="grid gap-8 py-12 lg:grid-cols-12 lg:gap-10 lg:py-16">
      <blockquote className="font-heading text-[clamp(1.375rem,1.1rem+1vw,2rem)] leading-snug font-semibold text-pretty lg:col-span-8">
        “{item.texto}”
      </blockquote>
      <figcaption className="flex items-start gap-4 lg:col-span-4">
        {item.foto && (
          <div className="relative size-16 shrink-0 overflow-hidden rounded-full">
            <CmsPhoto photo={item.foto} sizes="4rem" className="object-cover" />
          </div>
        )}
        <div>
          <p translate="no" className="font-semibold">
            {item.nombre}
          </p>
          {item.cargo && <p className="text-muted-foreground">{item.cargo}</p>}
          {project && (
            <Link
              href={`/proyectos/${project.slug}`}
              className="mt-1 inline-flex min-h-11 items-center text-sun-300 underline underline-offset-4 hover:text-sun-500"
            >
              Ver el proyecto {project.name}
            </Link>
          )}
        </div>
      </figcaption>
    </figure>
  );
}
