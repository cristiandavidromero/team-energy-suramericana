import { cn } from "@/lib/utils";

// Piezas comunes de las páginas del panel: encabezado, paneles y estados.

/** Título de la página, una explicación corta y, a la derecha, la acción principal. */
export function PageHeader({
  title,
  description,
  action,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  /** Algo más bajo el título, como un enlace para volver. */
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 border-b border-border pb-8">
      <div className="min-w-0 max-w-3xl">
        {children}
        <h1 className="text-headline break-words">{title}</h1>
        {description && <p className="mt-3 text-lead text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-3">{action}</div>}
    </header>
  );
}

/** Bloque de la página con título. Los formularios y las listas largas van en uno. */
export function Panel({
  id,
  title,
  description,
  action,
  className,
  children,
}: {
  id: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn("mt-12", className)}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <h2 id={id} className="text-title">
            {title}
          </h2>
          {description && <p className="mt-2 text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Caja con fondo para un formulario dentro de un panel. */
export function FormBox({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mt-6 rounded-lg border border-border bg-card p-5 sm:p-7", className)}>{children}</div>;
}

export type Tone = "ok" | "attention" | "off" | "danger" | "info";

const tones: Record<Tone, string> = {
  ok: "bg-[#3ccf7a]",
  attention: "bg-sun-500",
  off: "bg-white/40",
  danger: "bg-destructive",
  info: "bg-[#6f9dff]",
};

/** Estado con un punto de color. El texto siempre dice el estado: el color solo acompaña. */
export function Status({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", tones[tone])} />
      {children}
    </span>
  );
}

/** Etiqueta pequeña, por ejemplo un rol. */
export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-sm border border-white/12 bg-white/[0.04] px-2 py-0.5 text-xs whitespace-nowrap">
      {children}
    </span>
  );
}

/** Lo que se muestra cuando una lista está vacía: qué falta y qué hacer. */
export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-6 rounded-lg border border-dashed border-white/15 px-6 py-10 text-center text-muted-foreground">
      {children}
    </p>
  );
}

/** Número con su nombre, para los resúmenes de arriba de una página. */
export function Figures({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl
      className={cn(
        "mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border",
        items.length === 3 ? "sm:grid-cols-3" : items.length >= 4 ? "sm:grid-cols-4" : "",
      )}
    >
      {items.map((item) => (
        <div key={item.label} className="bg-card px-5 py-4">
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="mt-1 font-mono text-2xl text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
