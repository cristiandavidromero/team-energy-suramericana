"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { NavItem } from "@/content/site";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

type NavLinksProps = {
  items: readonly NavItem[];
  variant: "desktop" | "mobile";
  onNavigate?: () => void;
};

export function NavLinks({ items, variant, onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <ul className={cn(variant === "desktop" ? "flex items-center gap-1" : "flex flex-col")}>
      {items.map((item, index) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onNavigate={onNavigate}
              className={cn(
                variant === "desktop"
                  ? [
                      "relative inline-flex h-10 items-center rounded-sm px-3.5 text-[0.9375rem] font-medium text-navy-900/75 transition-colors hover:text-navy-900",
                      // indicador ámbar inferior
                      "after:absolute after:inset-x-3.5 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-sun-500 after:transition-transform after:duration-300 after:ease-out-quart hover:after:scale-x-100",
                      "aria-[current=page]:text-navy-900 aria-[current=page]:after:scale-x-100",
                    ]
                  : [
                      "flex items-baseline gap-4 border-b border-white/10 py-4 font-heading text-[1.75rem] font-bold tracking-tight text-white/80 transition-colors hover:text-white",
                      "aria-[current=page]:text-sun-500",
                    ],
              )}
            >
              {variant === "mobile" && (
                <span className="font-mono text-xs font-medium text-white/40" aria-hidden>
                  {String(index + 1).padStart(2, "0")}
                </span>
              )}
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
