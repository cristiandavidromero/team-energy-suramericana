import { cn } from "@/lib/utils";

import { Container } from "./container";

const tones = {
  default: "bg-background text-foreground",
  paper: "bg-paper text-foreground",
  navy: "bg-navy-900 text-white",
} as const;

type SectionProps = React.ComponentProps<"section"> & {
  tone?: keyof typeof tones;
  /** Ancho del contenedor interno. */
  container?: React.ComponentProps<typeof Container>["size"];
};

export function Section({
  tone = "default",
  container = "wide",
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      data-tone={tone}
      className={cn("group/section relative isolate py-20 sm:py-28 lg:py-32", tones[tone], className)}
      {...props}
    >
      <Container size={container}>{children}</Container>
    </section>
  );
}

type SectionHeaderProps = {
  id?: string;
  kicker?: string;
  title: string;
  lead?: string;
  className?: string;
  children?: React.ReactNode;
};

/** Encabezado de sección: título (h2) y entradilla opcional, alineado a la izquierda. */
export function SectionHeader({ id, kicker, title, lead, className, children }: SectionHeaderProps) {
  return (
    <div className={cn("max-w-3xl", className)}>
      {kicker && (
        <p className="text-eyebrow mb-4 text-sun-600 group-data-[tone=navy]/section:text-sun-500">
          {kicker}
        </p>
      )}
      <h2 id={id} className="text-headline">
        {title}
      </h2>
      {lead && (
        <p className="mt-6 max-w-2xl text-lead text-muted-foreground group-data-[tone=navy]/section:text-white/70">
          {lead}
        </p>
      )}
      {children}
    </div>
  );
}
