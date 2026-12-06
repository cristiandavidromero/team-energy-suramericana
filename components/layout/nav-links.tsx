"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavItem } from "@/content/site";
import { cn } from "@/lib/utils";

import { NavDropdown } from "./nav-dropdown";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

const linkStyles = {
  desktop: [
    "relative inline-flex h-10 items-center rounded-sm px-3 text-[0.9375rem] whitespace-nowrap 2xl:px-3.5 font-medium text-white/70 transition-colors hover:text-white",
    // indicador ámbar inferior
    "after:absolute after:inset-x-3 after:bottom-1 2xl:after:inset-x-3.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-sun-500 after:transition-transform after:duration-300 after:ease-out-quart hover:after:scale-x-100",
    "aria-[current]:text-white aria-[current]:after:scale-x-100",
  ],
  mobile: [
    "flex py-4 font-heading text-[1.75rem] font-bold tracking-tight text-white/80 transition-colors hover:text-white",
    "aria-[current]:text-sun-500",
  ],
};

type NavLinksProps = {
  items: readonly NavItem[];
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
};

/**
 * La dirección actual va dentro de Suspense. Al volver a crear la plantilla de
 * una ruta como `/proyectos/[slug]`, Next todavía no conoce la dirección: sin
 * Suspense, esas páginas responden con error 500. Mientras tanto se muestra el
 * mismo menú, sin resaltar la página.
 */
export function NavLinks(props: NavLinksProps) {
  return (
    <Suspense fallback={<NavList {...props} pathname="" />}>
      <CurrentNavLinks {...props} />
    </Suspense>
  );
}

function CurrentNavLinks(props: NavLinksProps) {
  return <NavList {...props} pathname={usePathname()} />;
}

function NavList({ items, variant, onNavigate, pathname }: NavLinksProps & { pathname: string }) {
  const desktop = variant === "desktop";

  return (
    <ul className={cn(desktop ? "flex items-center gap-1" : "flex flex-col")}>
      {items.map((item) => {
        // "page" es la página actual; "true", una página dentro de esa sección.
        const current = pathname === item.href ? "page" : isActive(pathname, item.href) ? "true" : undefined;
        const link = (
          <Link
            href={item.href}
            aria-current={current}
            onNavigate={onNavigate}
            className={cn(linkStyles[variant], desktop && item.children && "pr-1 after:right-1")}
          >
            {item.label}
          </Link>
        );

        if (desktop && item.children) {
          return (
            <NavDropdown key={item.href} label={item.label} items={item.children} pathname={pathname}>
              {link}
            </NavDropdown>
          );
        }

        return (
          <li key={item.href} className={cn(!desktop && "border-b border-white/10")}>
            {link}
            {item.children && (
              <ul className="-mt-1 flex flex-col pb-4 pl-4">
                {item.children.map((child) => (
                  <li key={child.href}>
                    <Link
                      href={child.href}
                      aria-current={pathname === child.href ? "page" : undefined}
                      onNavigate={onNavigate}
                      className="flex min-h-11 items-center text-lg text-white/70 transition-colors hover:text-white aria-[current=page]:text-sun-500"
                    >
                      {child.label}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
