// Límites de la biblioteca. Los usan el navegador y el servidor.

/** Después de que el navegador hace más liviana la foto. */
export const MAX_IMAGE_BYTES = 4_000_000;
export const MAX_VIDEO_BYTES = 30_000_000;

/** Suma de los archivos de una carga, con un margen para los demás datos. */
export const MAX_UPLOAD_BYTES = MAX_VIDEO_BYTES + MAX_IMAGE_BYTES + 100_000;

export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";
export const VIDEO_ACCEPT = "video/mp4";
