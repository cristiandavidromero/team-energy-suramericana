import { MAX_UPLOAD_BYTES } from "@/lib/cms/media-limits";
import { handleApi } from "@/lib/server/api";
import { ServiceError } from "@/lib/server/errors";
import { authorizeUpload, listMedia, uploadImage, uploadVideo } from "@/lib/server/media";

/** Biblioteca de fotos y videos del sitio. */
export function GET(request: Request) {
  return handleApi(request, (actor) => listMedia(actor));
}

const tooLarge = () => new ServiceError("datos_invalidos", "Los archivos pesan demasiado.");

/** Lee el cuerpo sin pasar del límite, aunque la solicitud no diga cuánto pesa. */
async function readLimited(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new ServiceError("datos_invalidos", "Falta el archivo.");

  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_UPLOAD_BYTES) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(new Uint8Array(value));
  }
  return new Response(new Blob(chunks), {
    headers: { "content-type": request.headers.get("content-type") ?? "" },
  })
    .formData()
    .catch(() => {
      throw new ServiceError("datos_invalidos", "No pudimos leer el archivo.");
    });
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
    const form = await readLimited(request);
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
