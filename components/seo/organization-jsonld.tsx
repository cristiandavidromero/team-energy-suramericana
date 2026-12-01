import { site } from "@/content/site";
import type { Company } from "@/lib/company";
import { siteUrl } from "@/lib/site-url";

/** Datos estructurados de la empresa (schema.org) para buscadores. */
export function OrganizationJsonLd({ company }: { company: Company }) {
  const { direccion } = company;
  const data = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#empresa`,
    name: site.legalName,
    alternateName: site.name,
    description: company.descripcion,
    url: siteUrl,
    logo: `${siteUrl}/icon.png`,
    image: `${siteUrl}/opengraph-image.png`,
    telephone: company.telefono,
    email: company.correo,
    address: {
      "@type": "PostalAddress",
      streetAddress: direccion.calle,
      addressLocality: direccion.ciudad,
      addressRegion: direccion.departamento,
      addressCountry: "CO",
    },
    areaServed: { "@type": "Country", name: "Colombia" },
    knowsAbout: company.temas,
    sameAs: company.redes.map(({ enlace }) => enlace),
  };

  return (
    <script
      type="application/ld+json"
      // El equipo edita estos datos en el CMS: se escapa "<" para que no puedan cerrar la etiqueta.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
