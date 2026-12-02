import Link from "next/link";
import { GaugeIcon, HardHatIcon, LifeBuoyIcon, PackageIcon, RulerIcon, ZapIcon, type LucideIcon } from "lucide-react";

import { Section, SectionHeader } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import type { serviceIcons } from "@/lib/cms/page-fields";
import type { PublicData } from "@/lib/server/site-content";

const icons: Record<keyof typeof serviceIcons, LucideIcon> = {
  medidor: GaugeIcon,
  regla: RulerIcon,
  paquete: PackageIcon,
  casco: HardHatIcon,
  rayo: ZapIcon,
  soporte: LifeBuoyIcon,
};

export function HomeServices({ content }: { content: PublicData["pagina_inicio"]["servicios"] }) {
  const { lista, otros } = content;

  return (
    <Section tone="paper" aria-labelledby="soluciones">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="soluciones" title={content.titulo} lead={content.texto} />
        <Link
          href="/soluciones"
          className={buttonVariants({ variant: "secondary", size: "lg", className: "self-start lg:self-auto" })}
        >
          Ver todas las soluciones
        </Link>
      </div>

      <ul className="mt-14 grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 lg:mt-16 lg:grid-cols-3">
        {lista.map(({ icono, titulo, texto }, i) => {
          const Icon = icons[icono || "rayo"];
          return (
            <li key={i} className="flex flex-col bg-background p-7 sm:p-8">
              <Icon aria-hidden className="size-7 text-sun-600" strokeWidth={1.6} />
              <h3 className="mt-8 text-title">{titulo}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">{texto}</p>
            </li>
          );
        })}
      </ul>

      {otros.length > 0 && (
        <p className="mt-8 text-[0.9375rem] text-muted-foreground">
          También desarrollamos{" "}
          {otros.map((item, i) => (
            <span key={i}>
              <strong className="font-semibold text-foreground">{item}</strong>
              {i < otros.length - 2 ? ", " : i === otros.length - 2 ? " y " : "."}
            </span>
          ))}
        </p>
      )}
    </Section>
  );
}
