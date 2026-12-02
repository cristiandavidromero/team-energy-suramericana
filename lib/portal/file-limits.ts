/** Límite de cada archivo privado. Los usan el navegador y el servidor. */
export const MAX_PRIVATE_BYTES = 20 * 1024 * 1024;

/** Margen para los demás datos de la solicitud. */
export const MAX_PRIVATE_UPLOAD = MAX_PRIVATE_BYTES + 100_000;

const megabytes = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

/** "850 kB" o "1,2 MB". */
export function formatBytes(bytes: number) {
  return bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000))} kB`
    : `${megabytes.format(bytes / 1_000_000)} MB`;
}

/**
 * Nombre seguro para guardar y descargar: sin carpetas ni caracteres
 * especiales, y con la extensión del contenido real.
 */
export function cleanFileName(name: string, extension: string) {
  const base = name
    .normalize("NFC")
    .split(/[\\/]/)
    .at(-1)!
    .replace(/\.[^.]*$/, "")
    // También los caracteres invisibles que cambian el orden del texto.
    .replace(/[\p{C}"<>:|?*%;]/gu, " ")
    .replace(/\s+/g, " ")
    .replace(/^[. ]+|[. ]+$/g, "")
    .slice(0, 100)
    .trim();
  return `${base || "archivo"}.${extension}`;
}
