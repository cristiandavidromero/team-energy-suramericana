import { cn } from "@/lib/utils";

// Tabla del panel, con la API de shadcn/ui. Va dentro de un marco con su propio
// desplazamiento horizontal, para que una tabla ancha no mueva toda la página.

export function Table({
  className,
  caption,
  children,
  ...props
}: React.ComponentProps<"table"> & { caption?: string }) {
  return (
    <div className="relative mt-6 overflow-x-auto rounded-lg border border-border bg-card">
      <table className={cn("w-full border-collapse text-left text-sm", className)} {...props}>
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return <thead className={cn("bg-white/[0.04]", className)} {...props} />;
}

export function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return <tbody className={cn("divide-y divide-border", className)} {...props} />;
}

export function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr className={cn("align-middle transition-colors hover:bg-white/[0.025]", className)} {...props} />;
}

export function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cn("px-4 py-3 text-[0.8125rem] font-medium whitespace-nowrap text-muted-foreground", className)}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return <td className={cn("px-4 py-3.5", className)} {...props} />;
}
