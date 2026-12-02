import { z } from "zod";

import { MAX_PRIVATE_UPLOAD } from "@/lib/portal/file-limits";
import { handleApi } from "@/lib/server/api";
import { ServiceError } from "@/lib/server/errors";
import { authorizeProjectUpload, uploadProjectFile, uploadProjectFileFromQuarantine } from "@/lib/server/project-files";
import { readLimitedForm } from "@/lib/server/read-form";

type Context = RouteContext<"/api/v1/projects/[projectId]/records/[recordId]/files">;

const finishSchema = z.strictObject({ pathname: z.string().max(400), name: z.string().max(300) });

/**
 * Sube una versión de un archivo privado. Dos formas:
 * - Formulario con `archivo` (este computador): el permiso se comprueba antes de leerlo.
 * - JSON con `pathname` (Vercel Blob): termina una subida directa a la cuarentena.
 */
export function POST(request: Request, { params }: Context) {
  return handleApi(request, async (actor) => {
    const { projectId, recordId } = await params;
    if (request.headers.get("content-type")?.startsWith("application/json")) {
      const input = finishSchema.parse(await request.json().catch(() => ({})));
      return uploadProjectFileFromQuarantine(actor, projectId, recordId, input);
    }
    await authorizeProjectUpload(actor, projectId, recordId);
    const file = (await readLimitedForm(request, MAX_PRIVATE_UPLOAD)).get("archivo");
    if (!(file instanceof File)) throw new ServiceError("datos_invalidos", "Falta el archivo.");
    return uploadProjectFile(actor, projectId, recordId, {
      name: file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
    });
  });
}
