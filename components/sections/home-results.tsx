import Link from "next/link";

import { Section, SectionHeader } from "@/components/primitives/section";
import { ExampleNotice } from "@/components/content/example-notice";
import { ResultMetrics } from "@/components/results/result-metrics";
import { buttonVariants } from "@/components/ui/button";
import { resultsPage } from "@/content/results";
import { getResults } from "@/lib/results";

/** Primer caso publicado. Si no hay casos, la sección no aparece. */
export function HomeResults() {
  const [result] = getResults();
  if (!result) return null;

  return (
    <Section aria-labelledby="resultados">
      {result.example && <ExampleNotice>{resultsPage.example}</ExampleNotice>}
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="resultados" title={resultsPage.title} lead={resultsPage.lead} />
        <Link
          href="/resultados"
          className={buttonVariants({ variant: "outline", size: "lg", className: "self-start lg:self-auto" })}
        >
          Ver las facturas comparadas
        </Link>
      </div>
      <p className="mt-12 mb-5 text-title">{result.titulo}</p>
      <ResultMetrics result={result} />
      <p className="mt-5 max-w-4xl text-sm leading-relaxed text-muted-foreground">{resultsPage.caveat}</p>
    </Section>
  );
}
