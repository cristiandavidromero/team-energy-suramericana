import type { Metadata } from "next";

import { AboutView } from "@/components/sections/about-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/nosotros", (await getSection("pagina_nosotros")).buscadores);
}

export default async function AboutPage() {
  return <AboutView content={await getSection("pagina_nosotros")} />;
}
