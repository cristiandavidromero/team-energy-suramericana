import { photoToJpeg } from "@/lib/prepare-photo";

import { MAX_PRIVATE_BYTES } from "./file-limits";

// Solo en el navegador.

/** Las fotos grandes se reducen antes de subirlas. El servidor las vuelve a crear. */
const IMAGE_TARGET_BYTES = 3_500_000;

type Result = { ok: true; number: number } | { ok: false; message: string };

const failed = (message: string): Result => ({ ok: false, message });

async function readResult(response: Response): Promise<Result> {
  const body = await response.json().catch(() => null);
  if (response.ok && body?.data) return { ok: true, number: body.data.number };
  return failed(body?.error?.message ?? "No pudimos subir el archivo. Intente de nuevo.");
}

/** Nombre seguro para la carpeta de cuarentena. El nombre real se guarda aparte. */
const safeName = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9.-]+/g, "-")
    .replace(/\.{2,}/g, ".")
    .slice(-80) || "archivo";

/**
 * Sube una versión de un archivo privado. El servidor revisa el permiso y el
 * contenido. `direct`: el archivo va primero a la cuarentena de Vercel Blob,
 * sin pasar por el límite de 4,5 MB de las funciones de Vercel.
 */
export async function uploadPrivateFile(projectId: string, recordId: string, file: File, direct = false): Promise<Result> {
  let content: Blob = file;
  if (file.type.startsWith("image/")) {
    try {
      content = await photoToJpeg(file, IMAGE_TARGET_BYTES);
    } catch {
      return failed("No pudimos abrir la foto. Use una JPG, PNG o WebP.");
    }
  }
  if (content.size > MAX_PRIVATE_BYTES) return failed("El archivo pesa más de 20 MB.");
  const base = `/api/v1/projects/${projectId}/records/${recordId}`;

  try {
    if (direct) {
      const { upload } = await import("@vercel/blob/client");
      const uploaded = await upload(`cuarentena/${projectId}/${recordId}/${safeName(file.name)}`, content, {
        access: "private",
        handleUploadUrl: `${base}/upload`,
        contentType: content.type || file.type,
      }).catch((error: unknown) => {
        // Solo el motivo que da el almacén, para soporte; nunca el contenido del archivo.
        console.warn("[subida directa]", error instanceof Error ? error.message : error);
        return undefined;
      });
      if (!uploaded) return failed("No pudimos subir el archivo. Revise su internet e intente de nuevo.");
      return readResult(
        await fetch(`${base}/files`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ pathname: uploaded.pathname, name: file.name }),
        }),
      );
    }
    const form = new FormData();
    form.set("archivo", content, file.name);
    return readResult(await fetch(`${base}/files`, { method: "POST", body: form }));
  } catch {
    return failed("No hay conexión. Revise su internet e intente de nuevo.");
  }
}
