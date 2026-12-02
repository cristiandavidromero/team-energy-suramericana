import { logoToPng, OpaqueLogoError, photoToJpeg } from "@/lib/prepare-photo";

import { toLibraryItem, type LibraryItem } from "./library-item";
import { MAX_VIDEO_BYTES } from "./media-limits";

// Solo en el navegador: prepara el archivo y lo sube a la biblioteca.

/** Con margen frente al límite del servidor. */
const IMAGE_TARGET_BYTES = 3_500_000;
const VIDEO_TIMEOUT = 15_000;

/** Error con un mensaje que se puede mostrar. */
export class UploadError extends Error {}

/** Crea la portada con una imagen del comienzo del video. */
async function capturePoster(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";

  const once = (event: "loadeddata" | "seeked") =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Tardó demasiado")), VIDEO_TIMEOUT);
      video.addEventListener(event, () => (clearTimeout(timer), resolve()), { once: true });
      video.addEventListener("error", () => (clearTimeout(timer), reject(new Error("No se pudo leer"))), {
        once: true,
      });
    });

  try {
    const loaded = once("loadeddata");
    video.src = url;
    await loaded;
    const seeked = once("seeked");
    video.currentTime = Math.min(1, video.duration / 2);
    await seeked;

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context || canvas.width === 0) throw new Error("Sin imagen");
    context.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("Sin imagen");
    return blob;
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

/** Con Vercel Blob, el video va directo al almacén y aquí solo se envía su ruta. */
async function uploadsDirect() {
  const response = await fetch("/api/v1/media/upload", { cache: "no-store" });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new UploadError(body?.error?.message ?? "No pudimos subir el archivo. Intente de nuevo.");
  return body?.data?.direct === true;
}

async function uploadVideoDirect(file: File) {
  const { upload } = await import("@vercel/blob/client");
  const uploaded = await upload("cuarentena/medios/video.mp4", file, {
    access: "public",
    handleUploadUrl: "/api/v1/media/upload",
    contentType: "video/mp4",
  }).catch((error: unknown) => {
    // Solo el motivo que da el almacén, para soporte.
    console.warn("[subida directa]", error instanceof Error ? error.message : error);
    throw new UploadError("No pudimos subir el video. Revise su internet e intente de nuevo.");
  });
  return uploaded.pathname;
}

type UploadInput = {
  kind: LibraryItem["kind"];
  file: File;
  name: string;
  alt: string;
  /** Conserva el fondo transparente. */
  logo?: boolean;
};

export async function uploadMedia({ kind, file, name, alt, logo }: UploadInput) {
  const form = new FormData();
  form.set("nombre", name);
  form.set("descripcion", alt);

  if (kind === "imagen") {
    try {
      if (logo) form.set("foto", await logoToPng(file), "logo.png");
      else form.set("foto", await photoToJpeg(file, IMAGE_TARGET_BYTES), "foto.jpg");
    } catch (error) {
      if (error instanceof OpaqueLogoError) {
        throw new UploadError("El logo no tiene fondo transparente. Use un PNG o WebP sin fondo.");
      }
      throw new UploadError("No pudimos abrir la foto. Use una JPG, PNG o WebP.");
    }
  } else {
    if (file.size > MAX_VIDEO_BYTES) {
      throw new UploadError("El video pesa más de 30 MB. Súbalo a YouTube y use su enlace.");
    }
    try {
      form.set("portada", await capturePoster(file), "portada.jpg");
    } catch {
      throw new UploadError("No pudimos abrir el video. Use un MP4 en formato H.264 o súbalo a YouTube.");
    }
  }

  let response: Response;
  try {
    if (kind === "video") {
      if (await uploadsDirect()) form.set("video_ruta", await uploadVideoDirect(file));
      else form.set("video", file, "video.mp4");
    }
    response = await fetch("/api/v1/media", { method: "POST", body: form });
  } catch (error) {
    if (error instanceof UploadError) throw error;
    throw new UploadError("No hay conexión. Revise su internet e intente de nuevo.");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new UploadError(body?.error?.message ?? "No pudimos subir el archivo. Intente de nuevo.");
  return { item: toLibraryItem(body.data.asset), duplicate: Boolean(body.data.duplicate) };
}
