import { site } from "@/content/site";
import { siteUrl } from "@/lib/site-url";

/** Datos estructurados de la empresa (schema.org) para buscadores. */
export function OrganizationJsonLd() {
  const { contact } = site;
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#empresa`,
    name: site.legalName,
    alternateName: site.name,
    description: site.description,
    url: siteUrl,
    logo: `${siteUrl}/icon.png`,
    image: `${siteUrl}/opengraph-image.png`,
    telephone: contact.phoneE164,
    email: contact.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: contact.address.street,
      addressLocality: contact.address.city,
      addressRegion: contact.address.region,
      addressCountry: "CO",
    },
    areaServed: { "@type": "Country", name: "Colombia" },
    knowsAbout: [
      "Energía solar fotovoltaica",
      "Generación distribuida",
      "Almacenamiento de energía BESS",
      "Parques solares",
    ],
    sameAs: site.social.map((s) => s.href),
  };

  return (
    <script
      type="application/ld+json"
      // Contenido controlado (sin datos del usuario); se escapa "<" por seguridad.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
