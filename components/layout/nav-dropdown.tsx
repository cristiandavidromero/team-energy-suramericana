"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDownIcon } from "lucide-react";

import type { NavItem } from "@/content/site";
import { cn } from "@/lib/utils";

type NavDropdownProps = {
  label: string;
  items: NonNullable<NavItem["children"]>;
  pathname: string;
  /** Enlace principal. Siempre lleva a su página; la flecha abre el submenú. */
  children: React.ReactNode;
};

/** Submenú de escritorio: se abre con el mouse, el teclado o al tocar la flecha. */
export function NavDropdown({ label, items, pathname, children }: NavDropdownProps) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  // Con Cache Components el menú puede quedar montado: cerrarlo si se oculta.
  useLayoutEffect(() => () => setOpen(false), []);

  return (
    <li
      className="relative flex items-center"
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        buttonRef.current?.focus();
      }}
    >
      {children}
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Submenú de ${label}`}
        // Con el mouse ya se abrió al pasar por encima: el clic no debe cerrarlo.
        onClick={(event) => {
          const mouse = (event.nativeEvent as PointerEvent).pointerType === "mouse";
          setOpen((current) => (mouse ? true : !current));
        }}
        className="flex h-10 w-7 items-center justify-center rounded-sm text-white/70 transition-colors hover:text-white"
      >
        <ChevronDownIcon
          aria-hidden
          className={cn("size-4 transition-transform duration-200 motion-reduce:transition-none", open && "rotate-180")}
        />
      </button>

      {/* El relleno superior une el enlace con el panel, para que no se cierre al bajar el mouse */}
      <div id={panelId} hidden={!open} className="absolute top-full left-0 pt-2">
        <ul className="w-64 rounded-md border border-white/15 bg-navy-950 p-2 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.8)]">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={pathname === item.href ? "page" : undefined}
                onNavigate={() => setOpen(false)}
                className="block rounded-sm px-3.5 py-3 text-[0.9375rem] font-medium text-white/80 transition-colors hover:bg-white/8 hover:text-white aria-[current=page]:text-sun-500"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
