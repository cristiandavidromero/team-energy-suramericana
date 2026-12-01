import { MAX_PRIVATE_UPLOAD } from "@/lib/portal/file-limits";
import { handleApi } from "@/lib/server/api";
import { ServiceError } from "@/lib/server/errors";
import { authorizeProjectUpload, uploadProjectFile } from "@/lib/server/project-files";
import { readLimitedForm } from "@/lib/server/read-form";

type Context = RouteContext<"/api/v1/projects/[projectId]/records/[recordId]/files">;

/** Sube una versión de un archivo privado (`archivo`). El permiso se comprueba antes de leerlo. */
export function POST(request: Request, { params }: Context) {
  return handleApi(request, async (actor) => {
    const { projectId, recordId } = await params;
    await authorizeProjectUpload(actor, projectId, recordId);
    const file = (await readLimitedForm(request, MAX_PRIVATE_UPLOAD)).get("archivo");
    if (!(file instanceof File)) throw new ServiceError("datos_invalidos", "Falta el archivo.");
    return uploadProjectFile(actor, projectId, recordId, {
      name: file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
  });
}
