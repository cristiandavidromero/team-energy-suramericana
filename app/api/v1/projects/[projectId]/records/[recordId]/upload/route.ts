import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

import { MAX_PRIVATE_BYTES } from "@/lib/portal/file-limits";
import { handleApiResponse } from "@/lib/server/api";
import { ServiceError } from "@/lib/server/errors";
import { authorizeDirectUpload } from "@/lib/server/project-files";

type Context = RouteContext<"/api/v1/projects/[projectId]/records/[recordId]/upload">;

/**
 * Permiso para que el navegador suba un archivo directo a la cuarentena del
 * almacén privado. Solo entrega permisos: el aviso de "subida terminada" de
 * Vercel no se usa, porque el navegador termina la subida con la ruta `files`.
 */
export function POST(request: Request, { params }: Context) {
  return handleApiResponse(request, async (actor) => {
    const { projectId, recordId } = await params;
    const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
    if (body?.type !== "blob.generate-client-token") throw new ServiceError("datos_invalidos", "Solicitud no válida.");
    const result = await handleUpload({
      request,
      body,
      token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname) => ({
        allowedContentTypes: await authorizeDirectUpload(actor, projectId, recordId, pathname),
        maximumSizeInBytes: MAX_PRIVATE_BYTES,
        addRandomSuffix: true,
        allowOverwrite: false,
        // El permiso dura poco: solo para esta subida.
        validUntil: Date.now() + 10 * 60 * 1000,
      }),
    });
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  });
}
