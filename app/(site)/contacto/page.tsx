import type { Metadata } from "next";
import Image from "next/image";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { PageHeader } from "@/components/primitives/page-header";
import { Section } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { img } from "@/content/media";
import { mailUrl, site, telUrl, whatsappUrl } from "@/content/site";

export const metadata: Metadata = {
  title: "Contacto",
  description:
    "Solicite una evaluación energética para su empresa, finca o industria. TEAM ENERGY SURAMÉRICA, Calle 24 #10-77, Yopal, Casanare.",
};

export default function ContactPage() {
  const { contact } = site;
  const office = img("oficina");
  const channels = [
    { icon: PhoneIcon, label: "Teléfono", value: contact.phoneDisplay, href: telUrl(), mono: true },
    { icon: MailIcon, label: "Correo", value: contact.email, href: mailUrl() },
    {
      icon: MapPinIcon,
      label: "Oficina",
      value: `${contact.address.street}, ${contact.address.city}, ${contact.address.region}`,
    },
    { icon: ClockIcon, label: "Horario", value: contact.hours },
  ];

  return (
    <>
      <PageHeader
        title="Solicite una evaluación energética"
        lead="Cuéntenos sobre su proyecto solar y conversemos sobre cómo hacerlo realidad. Revisamos su consumo, el espacio disponible y la intención del proyecto."
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]}
      />

      <Section aria-label="Canales de contacto">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Formulario: se construye en el Hito 5 */}
          <div className="lg:col-span-7">
            <div className="flex min-h-80 flex-col justify-center rounded-md border border-dashed border-input bg-paper p-8 sm:p-10">
              <h2 className="text-title">Formulario de evaluación energética</h2>
              <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
                El formulario llega en el Hito 5. Mientras tanto, la forma más rápida de contactarnos es
                WhatsApp.
              </p>
              <div className="mt-6">
                <a
                  href={whatsappUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ variant: "secondary", size: "lg" })}
                >
                  <WhatsAppIcon data-icon="inline-start" />
                  Escribir por WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <h2 className="font-heading text-xl font-bold">Otros canales</h2>
            <address className="mt-6 not-italic">
              <dl className="divide-y divide-border border-y border-border">
                {channels.map(({ icon: Icon, label, value, href, mono }) => (
                  <div key={label} className="grid grid-cols-[2rem_1fr] gap-x-3 py-5">
                    <Icon aria-hidden className="mt-0.5 size-5 text-sun-600" />
                    <div>
                      <dt className="text-sm text-muted-foreground">{label}</dt>
                      <dd className={mono ? "mt-1 font-mono text-lg" : "mt-1 text-lg [overflow-wrap:anywhere]"}>
                        {href ? (
                          <a href={href} className="underline-offset-4 hover:text-sun-600 hover:underline">
                            {value}
                          </a>
                        ) : (
                          value
                        )}
                      </dd>
                    </div>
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
