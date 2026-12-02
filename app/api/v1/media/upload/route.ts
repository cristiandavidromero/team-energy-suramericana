import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

import { MAX_VIDEO_BYTES } from "@/lib/cms/media-limits";
import { handleApi, handleApiResponse } from "@/lib/server/api";
import { ServiceError } from "@/lib/server/errors";
import { authorizeDirectMediaUpload, mediaUploadMode } from "@/lib/server/media";

/** Si el navegador debe subir los videos directo al almacén público. */
export function GET(request: Request) {
  return handleApi(request, (actor) => mediaUploadMode(actor));
}

/**
 * Permiso para que el navegador suba un video a la cuarentena del almacén
 * público. Solo entrega permisos: el navegador termina la subida con
 * POST /api/v1/media, que revisa el video antes de guardarlo en la biblioteca.
 */
export function POST(request: Request) {
  return handleApiResponse(request, async (actor) => {
    const body = (await request.json().catch(() => null)) as HandleUploadBody | null;
    if (body?.type !== "blob.generate-client-token") throw new ServiceError("datos_invalidos", "Solicitud no válida.");
    const result = await handleUpload({
      request,
      body,
      token: process.env.PUBLIC_BLOB_READ_WRITE_TOKEN,
      onBeforeGenerateToken: async (pathname) => ({
        allowedContentTypes: await authorizeDirectMediaUpload(actor, pathname),
        maximumSizeInBytes: MAX_VIDEO_BYTES,
        addRandomSuffix: true,
        allowOverwrite: false,
        // Solo para esta subida.
        validUntil: Date.now() + 10 * 60 * 1000,
        cacheControlMaxAge: 60,
      }),
    });
    return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
  });
}
