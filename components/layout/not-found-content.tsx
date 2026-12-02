import Link from "next/link";

import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";

/** Contenido de la página 404, sin el encabezado ni el pie: cada sección pone su marco. */
export function NotFoundContent() {
  return (
    <section className="relative isolate bg-paper">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />
      <Container className="flex min-h-[60svh] flex-col justify-center py-24">
        <p className="font-mono text-sm text-ink-muted" data-numeric>
          Error 404: circuito abierto
        </p>
        <h1 className="mt-4 max-w-3xl text-headline">Esta página no está conectada.</h1>
        <p className="mt-6 max-w-xl text-lead text-muted-foreground">
          Es posible que el enlace haya cambiado o que la página aún esté en construcción.
        </p>
        <div className="mt-10">
          <Link href="/" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            Volver al inicio
          </Link>
        </div>
      </Container>
    </section>
  );
}
