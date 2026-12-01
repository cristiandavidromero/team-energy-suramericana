/** Suficiente para la letra pequeña de una factura y para las fotos grandes del sitio. */
const MAX_SIDE = 2400;
const QUALITIES = [0.85, 0.75, 0.65, 0.55];

/**
 * Crea la foto de nuevo en JPG: pesa menos y pierde los datos ocultos
 * (ubicación, fecha y modelo del celular). Solo funciona en el navegador.
 */
export async function photoToJpeg(file: Blob, targetBytes: number) {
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
    if (blob && blob.size <= targetBytes) break;
  }
  if (!blob) throw new Error("No se pudo crear la imagen");
  return blob;
}
