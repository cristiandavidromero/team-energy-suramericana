"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type AdminNavProps = { groups: { title: string; items: { label: string; href: string }[] }[] };

/** "page" es la página actual; "true", una página dentro de esa sección. */
function current(pathname: string, href: string) {
  if (pathname === href) return "page";
  return href !== "/admin" && pathname.startsWith(`${href}/`) ? "true" : undefined;
}

export function AdminNav({ groups }: AdminNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Panel">
      <ul className="flex gap-1 overflow-x-auto lg:flex-col lg:gap-5">
        {groups.map((group) => (
          <li key={group.title || "inicio"} className="contents lg:block">
            {group.title && (
              <p className="hidden px-4 pb-1.5 text-xs font-medium text-white/45 lg:block">{group.title}</p>
            )}
            <ul className="contents lg:flex lg:flex-col lg:gap-0.5">
              {group.items.map((item) => (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={current(pathname, item.href)}
                    className="flex min-h-11 items-center rounded-sm px-4 lg:min-h-10 font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white aria-[current]:bg-white/10 aria-[current]:text-sun-500"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
