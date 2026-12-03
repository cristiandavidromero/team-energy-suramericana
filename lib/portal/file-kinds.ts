import type { AcceptedFiles } from "./record-types";

// Tipos de archivo de los registros privados: lo que acepta cada uno y cómo
// se llaman para las personas. Los usan el navegador y el servidor.

const OFFICE = {
  word: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  excel: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  powerpoint: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

/** Para el campo de archivo (`accept`). */
export function acceptAttribute(accepts: AcceptedFiles) {
  return [
    accepts.pdf && "application/pdf,.pdf",
    accepts.image && "image/jpeg,image/png,image/webp",
    accepts.office && `${OFFICE.word},.docx,${OFFICE.excel},.xlsx,${OFFICE.powerpoint},.pptx`,
  ]
    .filter(Boolean)
    .join(",");
}

/** «PDF, Word, Excel, PowerPoint o foto JPG, PNG o WebP». */
export function acceptedText(accepts: AcceptedFiles) {
  const parts = [
    accepts.pdf && "PDF",
    ...(accepts.office ? ["Word (.docx)", "Excel (.xlsx)", "PowerPoint (.pptx)"] : []),
    accepts.image && "foto JPG, PNG o WebP",
  ].filter(Boolean) as string[];
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} o ${parts.at(-1)}` : (parts[0] ?? "");
}

export type FileKind = "pdf" | "word" | "excel" | "powerpoint" | "imagen" | "otro";

export const fileKindLabel: Record<FileKind, string> = {
  pdf: "PDF",
  word: "Word",
  excel: "Excel",
  powerpoint: "PowerPoint",
  imagen: "Imagen",
  otro: "Otro",
};

/** Tipo de un archivo guardado, por su tipo de contenido. */
export function fileKind(contentType: string): FileKind {
  if (contentType === "application/pdf") return "pdf";
  if (contentType === OFFICE.word) return "word";
  if (contentType === OFFICE.excel) return "excel";
  if (contentType === OFFICE.powerpoint) return "powerpoint";
  if (contentType.startsWith("image/")) return "imagen";
  return "otro";
}
