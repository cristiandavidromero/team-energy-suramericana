import { photoToJpeg } from "@/lib/prepare-photo";

import { MAX_PRIVATE_BYTES } from "./file-limits";

// Solo en el navegador.

/** Las fotos grandes se reducen antes de subirlas. El servidor las vuelve a crear. */
const IMAGE_TARGET_BYTES = 3_500_000;

type Result = { ok: true; number: number } | { ok: false; message: string };

const failed = (message: string): Result => ({ ok: false, message });

/** Sube una versión de un archivo privado. El servidor revisa el permiso y el contenido. */
export async function uploadPrivateFile(projectId: string, recordId: string, file: File): Promise<Result> {
  let content: Blob = file;
  if (file.type.startsWith("image/")) {
    try {
      content = await photoToJpeg(file, IMAGE_TARGET_BYTES);
    } catch {
      return failed("No pudimos abrir la foto. Use una JPG, PNG o WebP.");
    }
  }
  if (content.size > MAX_PRIVATE_BYTES) return failed("El archivo pesa más de 20 MB.");

  const form = new FormData();
  form.set("archivo", content, file.name);
  try {
    const response = await fetch(`/api/v1/projects/${projectId}/records/${recordId}/files`, {
      method: "POST",
      body: form,
    });
    const body = await response.json().catch(() => null);
    if (response.ok && body?.data) return { ok: true, number: body.data.number };
    return failed(body?.error?.message ?? "No pudimos subir el archivo. Intente de nuevo.");
  } catch {
    return failed("No hay conexión. Revise su internet e intente de nuevo.");
  }
}
