import Link from "next/link";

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
      <Container size="wide" className="flex h-16 items-center justify-between gap-6 sm:h-[4.5rem]">
        <Logo tone="dark" priority />

        <nav aria-label="Principal" className="hidden xl:block">
          <NavLinks items={site.nav} variant="desktop" />
        </nav>

        <div className="flex items-center gap-2">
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
