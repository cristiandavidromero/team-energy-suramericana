import { Section, SectionHeader } from "@/components/primitives/section";
import { guarantees, process } from "@/content/home";

import { ProcessTimeline } from "./process-timeline";

export function HomeProcess() {
  return (
    <Section aria-labelledby="proceso">
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <SectionHeader id="proceso" title={process.title} lead={process.lead} />
            <blockquote className="mt-10 max-w-md border-l-[3px] border-sun-500 pl-6 font-heading text-xl leading-snug font-semibold text-balance">
              {process.quote}
            </blockquote>
          </div>
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <ProcessTimeline steps={process.steps} />
        </div>
      </div>

      <ul
        aria-label="Nuestras garantías"
        className="mt-24 grid gap-8 border-t border-border pt-10 sm:grid-cols-3 lg:mt-32"
      >
        {guarantees.map((item) => (
          <li key={item.title}>
            <h3 className="font-heading text-lg font-bold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">{item.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
