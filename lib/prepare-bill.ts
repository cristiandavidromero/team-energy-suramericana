import { detectBillFormat } from "./bill-files";
import { photoToJpeg } from "./prepare-photo";

// Solo en el navegador: prepara cada archivo antes de enviarlo.

/** Meta por foto, para que quepan tres en el límite total. */
const TARGET_BYTES = 1_250_000;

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
    const blob = await photoToJpeg(file, TARGET_BYTES);
    return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.jpg`, { type: "image/jpeg" });
  } catch {
    throw new BillFileError(`No pudimos abrir la foto "${file.name}". Elija otra.`);
  }
}
