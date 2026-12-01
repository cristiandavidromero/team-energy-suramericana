import type { companyFields } from "./cms/page-fields";
import type { Resolved } from "./cms/fields";

// Datos de contacto de la empresa, como los usan las páginas. Vienen del CMS o
// de content/site-data.ts (ver lib/server/site-content.ts).

export type Company = Resolved<typeof companyFields>;
export type SocialNetwork = Exclude<Company["redes"][number]["red"], "">;

export const socialLabel: Record<SocialNetwork, string> = { instagram: "Instagram", facebook: "Facebook" };

/** "+573001234567" → "+57 300 123 4567", con espacios fijos para que no se parta en dos líneas. */
export function formatPhone(phone: string) {
  return phone.replace(/^(\+57)(\d{3})(\d{3})(\d{4})$/, "$1\u00a0$2\u00a0$3\u00a0$4");
}

/** Enlace de WhatsApp. Sin mensaje propio, usa el mensaje inicial de la empresa. */
export function whatsappUrl(company: Pick<Company, "telefono" | "mensaje_whatsapp">, message = company.mensaje_whatsapp) {
  return `https://wa.me/${company.telefono.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export function telUrl({ telefono }: Pick<Company, "telefono">) {
  return `tel:${telefono}`;
}

export function mailUrl({ correo }: Pick<Company, "correo">) {
  return `mailto:${correo}`;
}

/** "Calle 24 #10-77, Yopal, Casanare". */
export function formatAddress({ direccion }: Pick<Company, "direccion">) {
  return `${direccion.calle}, ${direccion.ciudad}, ${direccion.departamento}`;
}

export function mapsUrl(company: Pick<Company, "direccion">) {
  const query = encodeURIComponent(`${formatAddress(company)}, Colombia`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

/** Enlaces para cotizar un producto, con su nombre ya escrito. */
export function quoteLinks(company: Company, { nombre }: { nombre: string }) {
  return {
    whatsapp: whatsappUrl(company, `Hola, TEAM ENERGY. Quiero cotizar este producto: ${nombre}.`),
    form: `/contacto?producto=${encodeURIComponent(nombre)}`,
  };
}
