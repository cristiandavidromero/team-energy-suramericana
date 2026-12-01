import { cn } from "@/lib/utils";

/** Remaches de las placas de características. El contenedor debe ser `relative`. */
export function Rivets() {
  const base = "absolute size-1.5 rounded-full bg-white/20 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)]";
  return (
    <span aria-hidden>
      <span className={cn(base, "top-3 left-3")} />
      <span className={cn(base, "top-3 right-3")} />
      <span className={cn(base, "bottom-3 left-3")} />
      <span className={cn(base, "right-3 bottom-3")} />
    </span>
  );
}
