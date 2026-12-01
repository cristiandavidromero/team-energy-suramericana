import { MAX_UPLOAD_BYTES } from "@/lib/cms/media-limits";
import { handleApi } from "@/lib/server/api";
import { ServiceError } from "@/lib/server/errors";
import { authorizeUpload, listMedia, uploadImage, uploadVideo } from "@/lib/server/media";
import { readLimitedForm } from "@/lib/server/read-form";

/** Biblioteca de fotos y videos del sitio. */
export function GET(request: Request) {
  return handleApi(request, (actor) => listMedia(actor));
}

async function fileBytes(form: FormData, name: string) {
  const file = form.get(name);
  return file instanceof File ? new Uint8Array(await file.arrayBuffer()) : undefined;
}

/**
 * Sube una foto (`foto`) o un video con su portada (`video` y `portada`),
 * con `nombre` y `descripcion`. El permiso se comprueba antes de leer los archivos.
 */
export function POST(request: Request) {
  return handleApi(request, async (actor) => {
    await authorizeUpload(actor);
    const form = await readLimitedForm(request, MAX_UPLOAD_BYTES);
    const details = {
      name: String(form.get("nombre") ?? ""),
      defaultAlt: String(form.get("descripcion") ?? ""),
    };

    const image = await fileBytes(form, "foto");
    if (image) return uploadImage(actor, image, details);

    const [video, poster] = [await fileBytes(form, "video"), await fileBytes(form, "portada")];
    if (video && poster) return uploadVideo(actor, video, poster, details);
    throw new ServiceError("datos_invalidos", "Falta el archivo.");
  });
}
