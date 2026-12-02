import Link from "next/link";

import { Section, SectionHeader } from "@/components/primitives/section";
import { ExampleNotice, exampleText } from "@/components/content/example-notice";
import { ResultMetrics } from "@/components/results/result-metrics";
import { buttonVariants } from "@/components/ui/button";
import { getResults } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

/** Primer caso publicado. Si no hay casos, la sección no aparece. */
export async function HomeResults() {
  const [[result], content] = await Promise.all([getResults(), getSection("pagina_resultados")]);
  if (!result) return null;

  return (
    <Section aria-labelledby="resultados">
      {result.example && <ExampleNotice>{exampleText.resultado}</ExampleNotice>}
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="resultados" title={content.titulo} lead={content.texto} />
        <Link
          href="/resultados"
          className={buttonVariants({ variant: "outline", size: "lg", className: "self-start lg:self-auto" })}
        >
          Ver las facturas comparadas
        </Link>
      </div>
      <p className="mt-12 mb-5 text-title">{result.titulo}</p>
      <ResultMetrics result={result} />
      <p className="mt-5 max-w-4xl text-sm leading-relaxed text-muted-foreground">{content.aviso}</p>
    </Section>
  );
}
