import Link from "next/link";

import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { Rivets } from "@/components/primitives/rivets";
import { leadModalities } from "@/lib/portal/kinds";
import { modalityHelp, programCopy } from "@/lib/referrals/copy";
import { formatRate, modalityLabel } from "@/lib/referrals/rules";
import type { Program } from "@/lib/server/referrals";

import { ApplicationForm } from "./application-form";
import { TermsText } from "./terms-text";

export function ProgramView({ program }: { program: Program }) {
  const rate = { comercial: program.commercialRate, gestionado: program.managedRate };
  return (
    <>
      <PageHeader title={programCopy.title} lead={programCopy.lead} crumbs={[{ label: "Inicio", href: "/" }, { label: programCopy.title }]} />
      <Container size="wide" className="py-16 sm:py-20">
        {program.example && (
          <p role="note" className="mb-12 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
            <strong>Ejemplo ficticio.</strong> Estas condiciones solo existen para probar el programa en este computador. El
            programa no está abierto al público.
          </p>
        )}

        <section aria-labelledby="como" className="max-w-3xl">
          <h2 id="como" className="text-headline">
            Cómo funciona
          </h2>
          <ol className="mt-8 flex flex-col gap-6">
            {programCopy.steps.map((step, index) => (
              <li key={step} className="grid grid-cols-[3rem_1fr] items-baseline gap-4">
                <span className="font-mono text-sun-500">{String(index + 1).padStart(2, "0")}</span>
                <p className="text-lead">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="modalidades" className="mt-20">
          <h2 id="modalidades" className="text-headline">
            Modalidades
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            Los porcentajes no se suman. Team Energy elige la modalidad de cada caso con criterios escritos.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {leadModalities.map((modality) => (
              <div key={modality} className="relative rounded-md border border-white/15 bg-navy-950 p-7 text-white">
                <Rivets />
                <h3 className="text-title">{modalityLabel[modality]}</h3>
                <p className="mt-6 font-heading text-[clamp(2.75rem,2rem+2.5vw,4rem)] leading-none font-extrabold text-sun-500 [font-stretch:115%]">
                  {formatRate(rate[modality])}
                </p>
                <p className="mt-6 border-t border-white/10 pt-4 text-white/80">{modalityHelp[modality]}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="condiciones" className="mt-20 max-w-3xl">
          <h2 id="condiciones" className="text-headline">
            Condiciones
          </h2>
          <p className="mt-4 text-muted-foreground">
            Versión {program.number}. Al participar, usted acepta esta versión. Si cambia, se le pedirá aceptar la nueva; sus
            recomendaciones ya aceptadas conservan la anterior.
          </p>
          <TermsText terms={program} />
        </section>

        <section aria-labelledby="participar" className="mt-20">
          <h2 id="participar" className="text-headline">
            Solicite participar
          </h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            ¿Ya participa?{" "}
            <Link href="/acceso" className="underline underline-offset-4 hover:text-sun-300">
              Ingrese aquí
            </Link>
            .
          </p>
          <ApplicationForm />
        </section>
      </Container>
    </>
  );
}
