import { detectBillFormat } from "./bill-files";

// Solo en el navegador: prepara cada archivo antes de enviarlo.

/** Suficiente para leer la letra pequeña de una factura. */
const MAX_SIDE = 2400;
/** Meta por foto, para que quepan tres en el límite total. */
const TARGET_BYTES = 1_250_000;
const QUALITIES = [0.85, 0.75, 0.65, 0.55];

export class BillFileError extends Error {}

/**
 * Los PDF quedan igual. Las fotos se vuelven a crear en JPG: pesan menos y
 * pierden los datos ocultos (ubicación, fecha y modelo del celular).
 */
export async function prepareBill(file: File): Promise<File> {
  const format = detectBillFormat(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  if (!format) {
    throw new BillFileError(`"${file.name}" no es un PDF ni una foto JPG, PNG o WebP.`);
  }
  if (format === "pdf") return file;

  try {
    const blob = await toJpeg(file);
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    throw new BillFileError(`No pudimos abrir la foto "${file.name}". Elija otra.`);
  }
}

async function toJpeg(file: File) {
  // `from-image` respeta la orientación con la que se tomó la foto.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas no disponible");
  // Fondo blanco para las imágenes con transparencia.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  let blob: Blob | null = null;
  for (const quality of QUALITIES) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= TARGET_BYTES) break;
  }
  if (!blob) throw new Error("No se pudo crear la imagen");
  return blob;
}
