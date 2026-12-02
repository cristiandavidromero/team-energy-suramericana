const YOUTUBE =
  /^https:\/\/(?:youtu\.be\/|(?:www\.)?youtube\.com\/(?:watch\?v=|shorts\/))([\w-]{11})(?:[?&].*)?$/;

/** Código del video a partir de su enlace de YouTube, o `undefined` si no es válido. */
export function youtubeId(url: string) {
  return YOUTUBE.exec(url)?.[1];
}
