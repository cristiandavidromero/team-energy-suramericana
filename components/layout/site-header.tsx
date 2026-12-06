import Link from "next/link";
import { CircleUserRoundIcon } from "lucide-react";

import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";
import type { Company } from "@/lib/company";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader({ company }: { company: Company }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <Container size="wide" className="flex h-16 items-center justify-between gap-4 sm:h-[4.5rem] 2xl:gap-6">
        <Logo tone="dark" priority className="shrink-0" />

        <nav aria-label="Principal" className="hidden xl:block">
          <NavLinks items={site.nav} variant="desktop" />
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href={site.portal.href}
            prefetch={false}
            aria-label={site.portal.label}
            className={cn(
              buttonVariants({ variant: "ghost", size: "sm" }),
              "size-11 px-0 text-foreground/85 hover:text-foreground md:size-auto md:h-9 md:px-3 xl:size-11 xl:px-0 2xl:size-auto 2xl:h-9 2xl:px-3",
            )}
          >
            <CircleUserRoundIcon aria-hidden className="size-5 text-sun-500 md:size-4" />
            <span className="hidden md:inline xl:hidden 2xl:inline">{site.portal.shortLabel}</span>
          </Link>
          <Link
            href={site.cta.href}
            className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}
          >
            {site.cta.label}
          </Link>
          <MobileNav company={company} />
        </div>
      </Container>
    </header>
  );
}
