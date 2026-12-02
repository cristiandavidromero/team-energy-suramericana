"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { MenuIcon, PhoneIcon } from "lucide-react";

import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { site } from "@/content/site";
import { formatAddress, telUrl, whatsappUrl, type Company } from "@/lib/company";
import { cn } from "@/lib/utils";

import { NavLinks } from "./nav-links";

export function MobileNav({ company }: { company: Company }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // Con Cache Components las rutas quedan montadas (Activity): cerrar el
  // menú si este componente se oculta para no reaparecer abierto.
  useLayoutEffect(() => () => setOpen(false), []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon" className="xl:hidden" aria-label="Abrir menú" />
        }
      >
        <MenuIcon />
      </SheetTrigger>

      <SheetContent
        side="right"
        className="border-none bg-navy-950 p-0 text-white data-[side=right]:w-full data-[side=right]:sm:max-w-md [&_[data-slot=sheet-close]]:top-5 [&_[data-slot=sheet-close]]:right-5 [&_[data-slot=sheet-close]]:text-white [&_[data-slot=sheet-close]]:hover:bg-white/10"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 texture-cells" />
        <div className="relative flex h-full flex-col overflow-y-auto overscroll-contain px-6 pt-20 pb-8">
          <SheetTitle className="text-eyebrow text-sun-500">Menú</SheetTitle>
          <SheetDescription className="sr-only">
            Navegación principal de TEAM ENERGY SURAMÉRICA
          </SheetDescription>

          <nav aria-label="Principal" className="mt-4">
            <NavLinks items={site.nav} variant="mobile" onNavigate={close} />
          </nav>

          <div className="mt-auto flex flex-col gap-3 pt-10">
            <Link
              href={site.cta.href}
              onNavigate={close}
              className={cn(buttonVariants({ size: "lg" }), "w-full")}
            >
              {site.cta.longLabel}
            </Link>
            <div className="grid grid-cols-2 gap-3">
              <a
                href={whatsappUrl(company)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "inverse" }), "w-full")}
              >
                <WhatsAppIcon data-icon="inline-start" />
                WhatsApp
              </a>
              <a href={telUrl(company)} className={cn(buttonVariants({ variant: "inverse" }), "w-full")}>
                <PhoneIcon data-icon="inline-start" />
                Llamar
              </a>
            </div>
            <p className="mt-2 text-sm text-white/50">
              {formatAddress(company)}
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
