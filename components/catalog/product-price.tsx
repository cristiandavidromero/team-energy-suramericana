import { formatPrice } from "@/lib/catalog";

/** Precio total del producto o, si no tiene, el aviso de cotización. */
export function ProductPrice({ price }: { price?: number }) {
  if (price === undefined) return <p className="font-medium">Precio por cotización</p>;
  return (
    <p>
      <span data-numeric className="font-heading text-2xl font-bold">
        {formatPrice(price)}
      </span>{" "}
      <span className="text-sm text-muted-foreground">impuestos incluidos</span>
    </p>
  );
}
