import Link from "next/link";

import { projectCover } from "@/content/media";
import type { Project } from "@/content/projects";
import { cn } from "@/lib/utils";

import { ProjectPlate } from "./project-plate";

type ProjectGridProps = {
  projects: Project[];
  className?: string;
  headingLevel?: "h2" | "h3";
};

export function ProjectGrid({ projects, className, headingLevel = "h2" }: ProjectGridProps) {
  if (projects.length === 0) {
    return (
      <div className={cn("rounded-md border border-dashed border-input bg-background px-6 py-12", className)}>
        <p className="font-heading text-lg font-bold">No hay proyectos con esos filtros.</p>
        <p className="mt-2 text-muted-foreground">
          Pruebe con otra combinación o{" "}
          <Link href="/proyectos" scroll={false} className="font-semibold underline underline-offset-4">
            vea todo el portafolio
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <ul className={cn("grid gap-5 md:grid-cols-2 xl:grid-cols-3", className)}>
      {projects.map((project) => (
        <li key={project.slug} className="flex">
          <ProjectPlate
            project={project}
            linked
            headingLevel={headingLevel}
            cover={projectCover(project.slug)}
            className="w-full"
          />
        </li>
      ))}
    </ul>
  );
}
