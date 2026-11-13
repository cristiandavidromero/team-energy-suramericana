import Image from "next/image";

import logoMark from "@/public/brand/logo-mark.png";
import { cn } from "@/lib/utils";

type MediaSlotProps = {
  /** Qué irá aquí cuando llegue el material (Hito 4). */
  label: string;
  className?: string;
};

/**
 * Espacio reservado para foto o video propio. Se reemplaza en el Hito 4
 * con material de la carpeta "18. Material fotográfico". Nunca stock.
 */
export function MediaSlot({ label, className }: MediaSlotProps) {
  return (
    <figure
      className={cn(
        "relative isolate flex items-end overflow-hidden rounded-md border border-white/10 bg-navy-800",
        className,
      )}
    >
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells [--cells-line:rgb(255_255_255/0.09)] [--cells-size:36px]" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(120%_80%_at_80%_10%,rgb(245_166_35/0.22),transparent_60%)]"
      />
      <Image
        src={logoMark}
        alt=""
        aria-hidden
        className="absolute top-1/2 left-1/2 -z-10 w-2/5 -translate-x-1/2 -translate-y-1/2 opacity-[0.12] grayscale"
        sizes="200px"
      />
      <figcaption className="m-4 rounded-sm bg-navy-950/80 px-3 py-2 text-sm text-white/70">
        {label}
      </figcaption>
    </figure>
  );
}
