import Link from "next/link";

import { Section, SectionHeader } from "@/components/primitives/section";
import { ProjectPlate } from "@/components/projects/project-plate";
import { buttonVariants } from "@/components/ui/button";
import { projectsIntro } from "@/content/home";
import { getProjects } from "@/lib/server/public-projects";

export async function HomeProjects() {
  const projects = await getProjects();
  const [lead, ...rest] = projects.filter((project) => project.featured);

  return (
    <Section tone="navy" aria-labelledby="proyectos">
      <div aria-hidden className="absolute inset-0 -z-10 texture-cells" />

      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <SectionHeader id="proyectos" title={projectsIntro.title} lead={projectsIntro.lead} />
        <Link
          href="/proyectos"
          className={buttonVariants({ variant: "inverse", size: "lg", className: "self-start lg:self-auto" })}
        >
          Ver los {projects.length} proyectos
        </Link>
      </div>

      <div className="mt-14 grid gap-5 md:grid-cols-2 lg:mt-16 lg:grid-cols-3">
        {lead && (
          <ProjectPlate
            project={lead}
            size="lg"
            linked
            cover={lead.gallery[0]}
            className="md:col-span-2 lg:col-span-3"
          />
        )}
        {rest.map((project) => (
          <ProjectPlate key={project.slug} project={project} linked cover={project.gallery[0]} />
        ))}
      </div>
    </Section>
  );
}
