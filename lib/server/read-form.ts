import "server-only";

import { ServiceError } from "./errors";

const tooLarge = () => new ServiceError("datos_invalidos", "Los archivos pesan demasiado.");

/** Lee un formulario sin pasar del límite, aunque la solicitud no diga cuánto pesa. */
export async function readLimitedForm(request: Request, maxBytes: number) {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new ServiceError("datos_invalidos", "Falta el archivo.");

  const chunks: Uint8Array<ArrayBuffer>[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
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
