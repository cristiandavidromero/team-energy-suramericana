import Link from "next/link";

import { cn } from "@/lib/utils";

import { Container } from "./container";

type Crumb = { label: string; href?: string };

type PageHeaderProps = {
  title: string;
  lead?: string;
  /** Migas de pan; la última es la página actual (sin href). */
  crumbs?: Crumb[];
  className?: string;
  children?: React.ReactNode;
};

/** Cabecera de las páginas internas: banda navy con textura de celdas. */
export function PageHeader({ title, lead, crumbs, className, children }: PageHeaderProps) {
  return (
    <header className={cn("relative isolate overflow-hidden bg-navy-900 text-white", className)}>
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
      <div
        aria-hidden
        className="absolute -top-1/2 right-0 -z-10 h-[140%] w-1/2 bg-[radial-gradient(closest-side,rgb(245_166_35/0.12),transparent)]"
      />
      <Container size="wide" className="pt-12 pb-14 sm:pt-16 sm:pb-20">
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Ruta de navegación" className="mb-8 text-sm text-white/60">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {crumbs.map((crumb, i) => (
                <li key={crumb.label} className="flex items-center gap-2">
                  {i > 0 && <span aria-hidden className="text-white/30">/</span>}
                  {crumb.href ? (
                    <Link href={crumb.href} className="transition-colors hover:text-sun-300">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-white/90">
                      {crumb.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="max-w-4xl text-headline">{title}</h1>
        {lead && <p className="mt-6 max-w-2xl text-lead text-white/75">{lead}</p>}
        {children}
      </Container>
    </header>
  );
}
