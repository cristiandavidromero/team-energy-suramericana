import path from "node:path";

import { z } from "zod";

import { whatsappUrl } from "@/content/site";

import { assertPublicFile, baseFields, cachedInProduction, readContentFolder } from "./content-files";

// Productos de content/catalogo/*.md. Guía de edición: content/catalogo/_LEEME.md

const text = z.string().min(1);
const list = z.array(text).default([]);

const productSchema = z.strictObject({
  ...baseFields,
  nombre: text,
  tipo: text,
  resumen: text,
  /** Dato principal de la placa, por ejemplo 3.000 W de potencia. */
  destacado: z.strictObject({ valor: text, unidad: text, dato: text }).optional(),
  /** Precio total en pesos, con impuestos. Sin este dato se muestra "Precio por cotización". */
  precio: z.number().int().positive().optional(),
  caracteristicas: list,
  usos: list,
  entradas: list,
  salidas: list,
  ficha: z.array(z.strictObject({ dato: text, valor: text })).default([]),
  fotos: z
    .array(
      z.strictObject({
        archivo: z.string().regex(/^\/media\/.+\.(webp|jpe?g|png)$/, "debe ser una foto .webp, .jpg o .png de /media/"),
        descripcion: text,
      }),
    )
    .min(1, "agregue al menos una foto"),
  nota_fotos: text.optional(),
  pdf: z.string().regex(/^\/media\/.+\.pdf$/, "debe ser un archivo .pdf de /media/").optional(),
});

export type Product = z.infer<typeof productSchema> & { slug: string; body: string };

/** Productos publicados, en orden. */
export const getProducts = cachedInProduction((): Product[] =>
  readContentFolder({
    dir: path.join(process.cwd(), "content", "catalogo"),
    folder: "content/catalogo",
    schema: productSchema,
  }).map(({ slug, meta, body }) => {
    for (const photo of meta.fotos) assertPublicFile(photo.archivo);
    if (meta.pdf) assertPublicFile(meta.pdf);
    return { ...meta, slug, body };
  }),
);

export function getProduct(slug: string) {
  return getProducts().find((product) => product.slug === slug);
}

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

export function formatPrice(price: number) {
  return `${cop.format(price)} COP`;
}

/** Enlaces para cotizar, con el nombre del producto ya escrito. */
export function quoteLinks(product: Pick<Product, "nombre">) {
  return {
    whatsapp: whatsappUrl(`Hola, TEAM ENERGY. Quiero cotizar este producto: ${product.nombre}.`),
    form: `/contacto?producto=${encodeURIComponent(product.nombre)}`,
  };
}
