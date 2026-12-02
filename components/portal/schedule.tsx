import type { ClientView } from "@/lib/server/private-projects";

import { ProjectProgress, StageLine } from "./stage-line";

export function Schedule({ stages, progress }: Pick<ClientView, "stages" | "progress">) {
  if (stages.length === 0) return <p className="text-muted-foreground">El cronograma todavía no está disponible.</p>;
  return (
    <div className="max-w-3xl">
      {progress !== undefined && (
        <div className="mb-12">
          <ProjectProgress progress={progress} />
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Es la suma del peso de cada etapa por su avance, sin redondear hacia arriba.
          </p>
        </div>
      )}
      <StageLine stages={stages} detailed />
    </div>
  );
}
