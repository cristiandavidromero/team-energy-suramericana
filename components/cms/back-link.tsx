import Link from "next/link";
import type { Route } from "next";

/** Enlace para volver, encima del título. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href as Route}
      className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-sun-300"
    >
      {children}
    </Link>
  );
}
