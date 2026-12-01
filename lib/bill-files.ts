// Reglas de las facturas adjuntas. Las usan el navegador y el servidor.

/** Nombre del campo en el formulario. */
export const BILL_FIELD = "factura";

export const MAX_BILL_FILES = 3;

/**
 * Suma máxima de los archivos. Vercel rechaza solicitudes de más de 4,5 MB;
 * el resto del formulario necesita un margen (ver `bodySizeLimit` en next.config.ts).
 */
export const MAX_BILL_BYTES = 4_000_000;

export const billLimits = `Hasta ${MAX_BILL_FILES} archivos (PDF, JPG, PNG o WebP) que sumen máximo 4 MB.`;

/** Sin HEIC: así el iPhone entrega sus fotos en JPG. */
export const BILL_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";

const formats = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

export type BillFormat = keyof typeof formats;

export const billContentType = (format: BillFormat) => formats[format];

/** Formato real según los primeros bytes; no confía en el nombre ni en el tipo declarado. */
export function detectBillFormat(bytes: Uint8Array): BillFormat | undefined {
  const matches = (signature: string, offset = 0) =>
    [...signature].every((char, i) => bytes[offset + i] === char.charCodeAt(0));

  if (matches("%PDF-")) return "pdf";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (bytes[0] === 0x89 && matches("PNG\r\n\x1a\n", 1)) return "png";
  if (matches("RIFF") && matches("WEBP", 8)) return "webp";
  return undefined;
}

export const tooManyBills = `Adjunte máximo ${MAX_BILL_FILES} archivos.`;

/** Error de cantidad o tamaño, o `undefined` si cumple los límites. */
export function checkBillLimits(files: readonly { size: number }[]) {
  if (files.length > MAX_BILL_FILES) return tooManyBills;
  if (files.some((file) => file.size === 0)) return "Uno de los archivos está vacío. Elija otro.";
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BILL_BYTES) {
    return "Los archivos suman más de 4 MB. Quite alguno, use fotos o envíelos por WhatsApp.";
  }
  return undefined;
}
