import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { CmsPhoto } from "@/components/media/cms-photo";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { formatAddress, formatPhone, mailUrl, mapsUrl, telUrl, whatsappUrl, type Company } from "@/lib/company";
import type { PublicData } from "@/lib/server/site-content";

import { ContactForm } from "./contact-form";

type ContactViewProps = { content: PublicData["pagina_contacto"]; company: Company };

/** Contacto. La usan el sitio y la vista previa del CMS. */
export function ContactView({ content, company }: ContactViewProps) {
  const whatsapp = whatsappUrl(company);
  type Channel = { icon: typeof PhoneIcon; label: string; value: string; href?: string; mono?: boolean; external?: boolean };
  const channels: Channel[] = [
    { icon: PhoneIcon, label: "Teléfono", value: formatPhone(company.telefono), href: telUrl(company), mono: true },
    { icon: MailIcon, label: "Correo", value: company.correo, href: mailUrl(company) },
    {
      icon: MapPinIcon,
      label: "Oficina (cómo llegar)",
      value: formatAddress(company),
      href: mapsUrl(company),
      external: true,
    },
    { icon: ClockIcon, label: "Horario", value: company.horario },
  ];

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]}
      />

      <Section aria-label="Formulario y canales de contacto">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <ContactForm whatsapp={whatsapp} />
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-heading text-xl font-bold">Otros canales</h2>
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "secondary", size: "lg", className: "mt-6 w-full sm:w-auto" })}
            >
              <WhatsAppIcon data-icon="inline-start" />
              Escribir por WhatsApp
            </a>
            <address className="mt-6 not-italic">
              <dl className="divide-y divide-border border-y border-border">
                {channels.map(({ icon: Icon, label, value, href, mono, external }) => (
                  <div key={label} className="py-5">
                    <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Icon aria-hidden className="size-4 text-sun-600" />
                      {label}
                    </dt>
                      <dd className={mono ? "mt-1 pl-6 font-mono text-lg" : "mt-1 pl-6 text-lg [overflow-wrap:anywhere]"}>
                        {href ? (
                          <a
                            href={href}
                            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                            className="underline-offset-4 hover:text-sun-500 hover:underline"
                          >
                            {value}
                          </a>
                        ) : (
                          value
                        )}
                      </dd>
                  </div>
                ))}
              </dl>
            </address>
            <figure className="mt-8">
              <div className="relative aspect-[4/3] overflow-hidden rounded-md">
                <CmsPhoto
                  photo={content.foto}
                  sizes="(min-width: 1024px) 38vw, 100vw"
                  className="object-cover object-[50%_60%]"
                />
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                {content.pie_foto}
              </figcaption>
            </figure>
          </div>
        </div>
      </Section>
    </>
  );
}
