import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

import { site } from "@/content/site";
import { getSection } from "@/lib/server/site-content";
import { siteUrl } from "@/lib/site-url";

import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-sans",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
  preload: false,
});

// `openGraph` va aquí, junto a opengraph-image.png: si otro layout lo declara,
// el sitio pierde la imagen que aparece al compartirlo.
export async function generateMetadata(): Promise<Metadata> {
  const { descripcion, titulo_buscadores } = await getSection("empresa");
  return {
    metadataBase: new URL(siteUrl),
    alternates: { canonical: "/" },
    title: {
      default: `${site.name} | ${titulo_buscadores}`,
      template: `%s | ${site.name}`,
    },
    description: descripcion,
    applicationName: site.name,
    openGraph: {
      type: "website",
      locale: site.locale,
      siteName: site.name,
      title: site.name,
      description: descripcion,
    },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#050c1f",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-CO"
      className={`${archivo.variable} ${plexSans.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
