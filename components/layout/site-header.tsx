import Link from "next/link";
import { ArrowUpRightIcon } from "lucide-react";

import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <Container size="wide" className="flex h-16 items-center justify-between gap-6 sm:h-[4.5rem]">
        <Logo priority />

        <nav aria-label="Principal" className="hidden lg:block">
          <NavLinks items={site.nav} variant="desktop" />
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={site.cta.href}
            className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}
          >
            {site.cta.label}
            <ArrowUpRightIcon data-icon="inline-end" />
          </Link>
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
