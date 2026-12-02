import type { Program } from "@/lib/server/referrals";

/** Condiciones de una versión, para leerlas antes de aceptarlas. */
export function TermsText({ terms }: { terms: Program }) {
  const sections: [string, string][] = [
    ["Base de la comisión", terms.base],
    ["Cuándo se causa", terms.causation],
    ["Pago, impuestos y retenciones", terms.payment],
    ["Quién puede participar y exclusiones", terms.participation],
  ];
  return (
    <div className="mt-8 flex flex-col gap-8">
      <dl className="flex flex-col gap-6">
        {sections.map(([title, text]) => (
          <div key={title}>
            <dt className="font-medium">{title}</dt>
            <dd className="mt-2 leading-relaxed whitespace-pre-line text-muted-foreground">{text}</dd>
          </div>
        ))}
        <div>
          <dt className="font-medium">Protección de una recomendación</dt>
          <dd className="mt-2 text-muted-foreground">{terms.protectionDays} días desde que Team Energy la acepta.</dd>
        </div>
      </dl>
      <details>
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-medium underline underline-offset-4 hover:text-sun-300">
          Leer las condiciones completas
        </summary>
        <p className="mt-4 leading-relaxed whitespace-pre-line">{terms.body}</p>
      </details>
    </div>
  );
}
