import Image from "next/image";
import Link from "next/link";

import logoMark from "@/public/brand/logo-mark.png";
import { cn } from "@/lib/utils";

type LogoProps = {
  /** `light` sobre fondos claros (colores del logo); `dark` sobre navy. */
  tone?: "light" | "dark";
  className?: string;
  priority?: boolean;
};

/**
 * Logotipo horizontal: emblema del logo original + palabra en tipografía
 * de marca. La palabra se compone en HTML para que sea nítida a cualquier
 * tamaño (el logo original es un JPG cuadrado).
 */
export function Logo({ tone = "light", className, priority }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label="TEAM ENERGY SURAMÉRICA, ir al inicio"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-sm outline-offset-4",
        className,
      )}
    >
      <Image
        src={logoMark}
        alt=""
        priority={priority}
        className="h-10 w-auto transition-transform duration-300 ease-out-quart group-hover:-rotate-6 sm:h-11"
        sizes="48px"
      />
      <span aria-hidden translate="no" className="flex flex-col leading-none">
        <span className="font-heading text-[1.15rem] font-extrabold tracking-[-0.01em] [font-stretch:110%] sm:text-[1.25rem]">
          <span className={tone === "light" ? "text-sun-600" : "text-sun-500"}>TEAM </span>
          {tone === "light" ? (
            <>
              <span className="text-navy-700">ENE</span>
              <span className="text-signal">RGY</span>
            </>
          ) : (
            <span className="text-white">ENERGY</span>
          )}
        </span>
        <span
          className={cn(
            "mt-1 font-mono text-[0.625rem] font-medium tracking-[0.32em]",
            tone === "light" ? "text-ink-muted" : "text-white/60",
          )}
        >
          SURAMÉRICA
        </span>
      </span>
    </Link>
  );
}
