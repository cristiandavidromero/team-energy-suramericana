import Link from "next/link";
import { cacheLife } from "next/cache";
import { CircleUserRoundIcon, ClockIcon, MailIcon, MapPinIcon, PhoneIcon } from "lucide-react";

import { SocialIcon, WhatsAppIcon } from "@/components/icons/brand-icons";
import { Container } from "@/components/primitives/container";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/content/site";
import { formatPhone, mailUrl, socialLabel, telUrl, whatsappUrl, type Company } from "@/lib/company";
import type { PublicData } from "@/lib/server/site-content";
import { cn } from "@/lib/utils";

import { Logo } from "./logo";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

type SiteFooterProps = {
  company: Company;
  services: PublicData["pagina_soluciones"]["lineas"];
  /** El enlace aparece con la primera noticia. No cabe en el menú principal. */
  hasNews: boolean;
};

export function SiteFooter({ company, services, hasNews }: SiteFooterProps) {
  const links = [...site.nav, ...(hasNews ? [{ label: "Noticias", href: "/noticias" as const }] : [])];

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
            <p className="text-eyebrow text-sun-500">{company.cierre.etiqueta}</p>
            <p className="mt-4 text-headline text-white">
              {company.cierre.titulo}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href={site.cta.href} className={buttonVariants({ size: "lg" })}>
              {site.cta.longLabel}
            </Link>
            <a
              href={whatsappUrl(company)}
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
              {company.descripcion}
            </p>
          </div>

          <nav aria-label="Pie de página" className="lg:col-span-2">
            <h2 className="text-eyebrow text-white/45">Sitio</h2>
            <ul className="mt-5 flex flex-col gap-3">
              {links.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[0.9375rem] text-white/80 transition-colors hover:text-sun-300"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href={site.portal.href}
                  prefetch={false}
                  className="inline-flex items-center gap-2 text-[0.9375rem] text-white/80 transition-colors hover:text-sun-300"
                >
                  <CircleUserRoundIcon aria-hidden className="size-4 text-sun-500" />
                  {site.portal.label}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="lg:col-span-3">
            <h2 className="text-eyebrow text-white/45">Servicios</h2>
            <ul className="mt-5 flex flex-col gap-3 text-[0.9375rem] text-white/80">
              {services.map((service) => (
                <li key={service.ancla}>
                  <Link
                    href={`/soluciones#${service.ancla}`}
                    className="transition-colors hover:text-sun-300"
                  >
                    {service.titulo}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h2 className="text-eyebrow text-white/45">Contacto</h2>
            <address className="mt-5 flex flex-col gap-4 text-[0.9375rem] not-italic text-white/80">
              <a href={telUrl(company)} className="flex items-start gap-3 transition-colors hover:text-sun-300">
                <PhoneIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                <span className="font-mono">{formatPhone(company.telefono)}</span>
              </a>
              <a href={mailUrl(company)} className="flex items-start gap-3 [overflow-wrap:anywhere] transition-colors hover:text-sun-300">
                <MailIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                {company.correo}
              </a>
              <p className="flex items-start gap-3">
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                <span>
                  {company.direccion.calle}
                  <br />
                  {company.direccion.ciudad}, {company.direccion.departamento}
                </span>
              </p>
              <p className="flex items-start gap-3">
                <ClockIcon className="mt-0.5 size-4 shrink-0 text-sun-500" aria-hidden />
                {company.horario}
              </p>
            </address>

            <ul className="mt-6 flex gap-2" aria-label="Redes sociales">
              {company.redes.map(
                ({ red, enlace }) =>
                  red && (
                    <li key={red}>
                      <a
                        href={enlace}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${socialLabel[red]} de TEAM ENERGY SURAMÉRICA`}
                        className={cn(
                          buttonVariants({ variant: "inverse", size: "icon" }),
                          "[&_svg]:size-[1.125rem]",
                        )}
                      >
                        <SocialIcon network={red} />
                      </a>
                    </li>
                  ),
              )}
            </ul>
          </div>
        </div>

        {/* Legal */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-8 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CurrentYear /> {site.legalName} Todos los derechos reservados.
          </p>
          <p>
            {company.direccion.ciudad}, {company.direccion.departamento}, Colombia
          </p>
        </div>
      </Container>
    </footer>
  );
}
