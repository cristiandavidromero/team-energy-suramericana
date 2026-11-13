import Link from "next/link";

import { Section, SectionHeader } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { services } from "@/content/home";

export function HomeServices() {
  return (
    <Section tone="paper" aria-labelledby="soluciones">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="soluciones" title={services.title} lead={services.lead} />
        <Link
          href="/soluciones"
          className={buttonVariants({ variant: "secondary", size: "lg", className: "self-start lg:self-auto" })}
        >
          Ver todas las soluciones
        </Link>
      </div>

      <ul className="mt-14 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
        {services.items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col bg-background p-7 sm:p-8">
            <Icon aria-hidden className="size-7 text-sun-600" strokeWidth={1.6} />
            <h3 className="mt-8 text-title">{title}</h3>
            <p className="mt-3 leading-relaxed text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-[0.9375rem] text-muted-foreground">
        También desarrollamos{" "}
        {services.also.map((item, i) => (
          <span key={item}>
            <strong className="font-semibold text-foreground">{item.toLowerCase()}</strong>
            {i < services.also.length - 2 ? ", " : i === services.also.length - 2 ? " y " : "."}
          </span>
        ))}
      </p>
    </Section>
  );
}
