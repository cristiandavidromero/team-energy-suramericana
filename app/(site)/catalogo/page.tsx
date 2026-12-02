import type { Metadata } from "next";

import { CatalogView } from "@/components/catalog/catalog-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getProducts } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/catalogo", (await getSection("pagina_catalogo")).buscadores);
}

export default async function CatalogPage() {
  const [products, content, company] = await Promise.all([
    getProducts(),
    getSection("pagina_catalogo"),
    getSection("empresa"),
  ]);
  return <CatalogView content={content} products={products} company={company} />;
}
