import type { Metadata } from "next";

import { MotionProvider } from "@/components/motion/motion-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WhatsAppButton } from "@/components/layout/whatsapp-button";
import { OrganizationJsonLd } from "@/components/seo/organization-jsonld";
import { site } from "@/content/site";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  const { descripcion } = await getSection("empresa");
  return {
    description: descripcion,
    openGraph: {
      type: "website",
      locale: site.locale,
      siteName: site.name,
      title: site.name,
      description: descripcion,
    },
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [company, solutions] = await Promise.all([getSection("empresa"), getSection("pagina_soluciones")]);

  return (
    <MotionProvider>
      <a
        href="#contenido"
        className="fixed top-3 left-3 z-50 -translate-y-24 rounded-sm bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white transition-transform focus-visible:translate-y-0"
      >
        Saltar al contenido
      </a>
      <SiteHeader company={company} />
      <main id="contenido" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <SiteFooter company={company} services={solutions.lineas} />
      <WhatsAppButton company={company} />
      <OrganizationJsonLd company={company} />
    </MotionProvider>
  );
}
