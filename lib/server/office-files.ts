import "server-only";

import { inflateRawSync } from "node:zlib";

// Reconoce documentos de Office modernos (.docx, .xlsx, .pptx) por su contenido
// real: son archivos ZIP con un [Content_Types].xml que dice qué son. Los que
// tienen macros (.docm, .xlsm, .pptm) se rechazan. No abre ni ejecuta nada más.

export type OfficeKind = "word" | "excel" | "powerpoint";

export const officeTypes: Record<OfficeKind, { contentType: string; extension: string }> = {
  word: { contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", extension: "docx" },
  excel: { contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", extension: "xlsx" },
  powerpoint: {
    contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    extension: "pptx",
  },
};

const MAX_TYPES_XML = 1_000_000;

/** Lee [Content_Types].xml del ZIP, o `undefined` si no es un ZIP de Office válido. */
function readContentTypes(bytes: Uint8Array): string | undefined {
  const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (data.length < 22 || data.readUInt32LE(0) !== 0x04034b50) return undefined;
  // Fin del directorio central: está en los últimos 64 kB.
  let end = -1;
  for (let i = data.length - 22; i >= Math.max(0, data.length - 65_557); i--) {
    if (data.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) return undefined;
  const entries = data.readUInt16LE(end + 10);
  let offset = data.readUInt32LE(end + 16);
  for (let n = 0; n < entries && offset + 46 <= data.length; n++) {
    if (data.readUInt32LE(offset) !== 0x02014b50) return undefined;
    const method = data.readUInt16LE(offset + 10);
    const compressed = data.readUInt32LE(offset + 20);
    const size = data.readUInt32LE(offset + 24);
    const nameLength = data.readUInt16LE(offset + 28);
    const extraLength = data.readUInt16LE(offset + 30);
    const commentLength = data.readUInt16LE(offset + 32);
    const local = data.readUInt32LE(offset + 42);
    const name = data.toString("utf8", offset + 46, offset + 46 + nameLength);
    if (name === "[Content_Types].xml") {
      if (size > MAX_TYPES_XML || local + 30 > data.length || data.readUInt32LE(local) !== 0x04034b50) return undefined;
      const start = local + 30 + data.readUInt16LE(local + 26) + data.readUInt16LE(local + 28);
      const raw = data.subarray(start, start + compressed);
      try {
        if (method === 0) return raw.toString("utf8");
        if (method === 8) return inflateRawSync(raw, { maxOutputLength: MAX_TYPES_XML }).toString("utf8");
      } catch {
        return undefined;
      }
      return undefined;
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return undefined;
}

/**
 * Qué documento de Office es, `undefined` si no lo es, o `"macros"` si tiene
 * macros (no se aceptan).
 */
export function detectOffice(bytes: Uint8Array): OfficeKind | "macros" | undefined {
  const types = readContentTypes(bytes);
  if (!types) return undefined;
  if (/macroEnabled/i.test(types) || /vbaProject/i.test(types)) return "macros";
  if (types.includes("wordprocessingml.document.main+xml")) return "word";
  if (types.includes("spreadsheetml.sheet.main+xml")) return "excel";
  if (types.includes("presentationml.presentation.main+xml")) return "powerpoint";
  return undefined;
}
