/** Suficiente para la letra pequeña de una factura y para las fotos grandes del sitio. */
const MAX_SIDE = 2400;
const QUALITIES = [0.85, 0.75, 0.65, 0.55];

/** Suficiente para un logo, que se muestra pequeño. */
const MAX_LOGO_SIDE = 1000;

async function draw(file: Blob, maxSide: number, background?: string) {
  // `from-image` respeta la orientación con la que se tomó la foto.
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas no disponible");
  if (background) {
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { canvas, context };
}

/** El logo no tiene ninguna parte transparente. */
export class OpaqueLogoError extends Error {}

/** Crea el logo de nuevo en PNG y conserva el fondo transparente. */
export async function logoToPng(file: Blob) {
  const { canvas, context } = await draw(file, MAX_LOGO_SIDE);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  let transparent = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 128) transparent += 1;
  // El sitio muestra los logos en blanco: sin transparencia, se vería un rectángulo.
  if (transparent < data.length / 4 / 20) throw new OpaqueLogoError("El logo no tiene fondo transparente");

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No se pudo crear la imagen");
  return blob;
}

/**
 * Crea la foto de nuevo en JPG: pesa menos y pierde los datos ocultos
 * (ubicación, fecha y modelo del celular). Solo funciona en el navegador.
 */
export async function photoToJpeg(file: Blob, targetBytes: number) {
  // Fondo blanco para las imágenes con transparencia.
  const { canvas } = await draw(file, MAX_SIDE, "#fff");

  let blob: Blob | null = null;
  for (const quality of QUALITIES) {
    blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= targetBytes) break;
  }
  if (!blob) throw new Error("No se pudo crear la imagen");
  return blob;
}
