import type { Product } from "@/lib/catalog";

/** Cifra principal del producto, como en las placas de características. */
export function ProductHighlight({ highlight }: { highlight: NonNullable<Product["destacado"]> }) {
  return (
    <p>
      <span className="block text-sm text-white/65">{highlight.dato}</span>
      <span className="mt-2 flex items-baseline gap-2" data-numeric>
        <span className="font-heading text-[clamp(3.25rem,2rem+5vw,6rem)] leading-none font-extrabold tracking-[-0.03em] text-sun-500 [font-stretch:115%]">
          {highlight.valor}
        </span>
        <span className="font-mono text-xl text-white/70">{highlight.unidad}</span>
      </span>
    </p>
  );
}
