import type { Metadata } from "next";

import { ContactView } from "@/components/contact/contact-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/contacto", (await getSection("pagina_contacto")).buscadores);
}

export default async function ContactPage() {
  const [content, company] = await Promise.all([getSection("pagina_contacto"), getSection("empresa")]);
  return <ContactView content={content} company={company} />;
}
