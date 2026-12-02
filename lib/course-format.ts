import { formatPrice } from "./catalog";
import { formatReviewed } from "./content-files";
import type { Course } from "./courses";

/** "Del 10 de marzo de 2027 al 12 de marzo de 2027" o una sola fecha. */
export function formatDateRange({ inicio, fin }: Pick<Course, "inicio" | "fin">) {
  return fin && fin !== inicio
    ? `Del ${formatReviewed(inicio)} al ${formatReviewed(fin)}`
    : formatReviewed(inicio);
}

export function formatCoursePrice(price: number | undefined) {
  if (price === undefined) return "Precio por confirmar";
  if (price === 0) return "Gratis";
  return `${formatPrice(price)} por persona, impuestos incluidos`;
}
