import type { Metadata } from "next";
import Image from "next/image";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { ContactForm } from "@/components/contact/contact-form";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { img } from "@/content/media";
import { mailUrl, mapsUrl, site, telUrl, whatsappUrl } from "@/content/site";

export const metadata: Metadata = {
  alternates: { canonical: "/contacto" },
  title: "Contacto",
  description:
    "Solicite una evaluación energética para su empresa, finca o industria. TEAM ENERGY SURAMÉRICA, Calle 24 #10-77, Yopal, Casanare.",
};

export default function ContactPage() {
  const { contact } = site;
  type Channel = { icon: typeof PhoneIcon; label: string; value: string; href?: string; mono?: boolean; external?: boolean };
  const office = img("oficina");
  const channels: Channel[] = [
    { icon: PhoneIcon, label: "Teléfono", value: contact.phoneDisplay, href: telUrl(), mono: true },
    { icon: MailIcon, label: "Correo", value: contact.email, href: mailUrl() },
    {
      icon: MapPinIcon,
      label: "Oficina (cómo llegar)",
      value: `${contact.address.street}, ${contact.address.city}, ${contact.address.region}`,
      href: mapsUrl(),
      external: true,
    },
    { icon: ClockIcon, label: "Horario", value: contact.hours },
  ];

  return (
    <>
      <PageHeader
        title="Solicite una evaluación energética"
        lead="Cuéntenos sobre su proyecto solar y conversemos sobre cómo hacerlo realidad. Revisamos su consumo, el espacio disponible y la intención del proyecto. Si quiere, adjunte su factura de energía en PDF o foto para facilitar la evaluación inicial."
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]}
      />

      <Section aria-label="Formulario y canales de contacto">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-heading text-xl font-bold">Otros canales</h2>
            <a
              href={whatsappUrl()}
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
                <Image
                  src={office.src}
                  alt={office.alt}
                  fill
                  placeholder="blur"
                  blurDataURL={office.blurDataURL}
                  sizes="(min-width: 1024px) 38vw, 100vw"
                  className="object-cover object-[50%_60%]"
                />
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">
                Nuestra oficina en Yopal, Casanare.
              </figcaption>
            </figure>
          </div>
        </div>
      </Section>
    </>
  );
}
