import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return (
    <SiteLayout>
    <section className="relative isolate bg-paper">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells-ink" />
      <Container className="flex min-h-[60svh] flex-col justify-center py-24">
        <p className="font-mono text-sm text-ink-muted" data-numeric>
          ERROR 404 · CIRCUITO ABIERTO
        </p>
        <h1 className="mt-4 max-w-3xl text-headline">Esta página no está conectada.</h1>
        <p className="mt-6 max-w-xl text-lead text-muted-foreground">
          Es posible que el enlace haya cambiado o que la página aún esté en construcción.
        </p>
        <div className="mt-10">
          <Link href="/" className={buttonVariants({ variant: "secondary", size: "lg" })}>
            <ArrowLeftIcon data-icon="inline-start" />
            Volver al inicio
          </Link>
        </div>
      </Container>
    </section>
    </SiteLayout>
  );
}
