import Link from "next/link";
import { cacheLife } from "next/cache";
import { ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { SocialIcon, WhatsAppIcon } from "@/components/icons/brand-icons";
import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { mailUrl, site, telUrl, whatsappUrl } from "@/content/site";
import { solutionLines } from "@/content/solutions";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

const services = solutionLines.map((line) => ({ id: line.id, title: line.title }));

export function SiteFooter() {
  const { contact } = site;

  return (
    <footer className="relative isolate overflow-hidden bg-navy-950 text-white">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells opacity-70" />
      <div
        aria-hidden
        className="absolute inset-x-0 top-0 -z-10 h-px bg-gradient-to-r from-transparent via-sun-500/60 to-transparent"
      />

      <Container size="wide" className="pt-16 pb-24 sm:pt-20 sm:pb-10">
        {/* Bloque CTA */}
        <div className="flex flex-col gap-8 border-b border-white/10 pb-14 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-eyebrow text-sun-500">Hablemos de energía</p>
            <p className="mt-4 text-headline text-white">
              Convierta su consumo en una inversión.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={site.cta.href} className={buttonVariants({ size: "lg" })}>
              {site.cta.longLabel}
            </Link>
            <a
              href={whatsappUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "inverse", size: "lg" })}
            >
              <WhatsAppIcon data-icon="inline-start" />
              Escríbanos por WhatsApp
            </a>
          </div>
        </div>

        {/* Columnas */}
        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Logo tone="dark" />
            <p className="mt-6 max-w-sm text-[0.9375rem] leading-relaxed text-white/65">
              {site.description}
            </p>
          </div>

          <nav aria-label="Pie de página" className="lg:col-span-2">
            <h2 className="text-eyebrow text-white/45">Sitio</h2>
            <ul className="mt-5 flex flex-col gap-3">
              {site.nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[0.9375rem] text-white/80 transition-colors hover:text-sun-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="text-eyebrow text-white/45">Servicios</h2>
            <ul className="mt-5 flex flex-col gap-3 text-[0.9375rem] text-white/80">
              {services.map((service) => (
                <li key={service.id}>
                  <Link
                    href={`/soluciones#${service.id}`}
                    className="transition-colors hover:text-sun-300"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-eyebrow text-white/45">Contacto</h2>
            <address className="mt-5 flex flex-col gap-4 text-[0.9375rem] not-italic text-white/80">
              <a href={telUrl()} className="flex items-start gap-3 transition-colors hover:text-sun-300">
                <PhoneIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                <span className="font-mono">{contact.phoneDisplay}</span>
              </a>
              <a href={mailUrl()} className="flex items-start gap-3 [overflow-wrap:anywhere] transition-colors hover:text-sun-300">
                <MailIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                {contact.email}
              </a>
              <p className="flex items-start gap-3">
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                <span>
                  {contact.address.street}
                  <br />
                  {contact.address.city}, {contact.address.region}
                </span>
              </p>
              <p className="flex items-start gap-3">
                <ClockIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                {contact.hours}
              </p>
            </address>

            <ul className="mt-6 flex gap-2" aria-label="Redes sociales">
              {site.social.map((social) => (
                <li key={social.network}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${social.label} de TEAM ENERGY SURAMÉRICA`}
                    className={cn(
                      buttonVariants({ variant: "inverse", size: "icon" }),
                      "[&_svg]:size-[1.125rem]",
                    )}
                  >
                    <SocialIcon network={social.network} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Legal */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CurrentYear /> {site.legalName} Todos los derechos reservados.
          </p>
          <p>Yopal, Casanare, Colombia</p>
        </div>
      </Container>
    </footer>
  );
}
