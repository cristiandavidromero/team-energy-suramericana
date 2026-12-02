import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

/** 404 de las áreas privadas: va dentro de su propio marco, sin el del sitio. */
export function PrivateNotFound({ home, label }: { home: string; label: string }) {
  return (
    <>
      <h1 className="text-headline">No encontramos lo que busca.</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Es posible que el enlace haya cambiado, que ya no exista o que su cuenta no tenga acceso.
      </p>
      <Link href={home} className={`${buttonVariants({ variant: "outline" })} mt-8`}>
        {label}
      </Link>
    </>
  );
}
