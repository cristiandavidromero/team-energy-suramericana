// Revisión de un MP4 sin convertirlo. Un MP4 está formado por cajas: 4 bytes de
// tamaño, 4 letras con el tipo y el contenido.

type Box = { type: string; start: number; end: number };

const latin1 = new TextDecoder("latin1");

function topLevelBoxes(bytes: Uint8Array): Box[] | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const boxes: Box[] = [];
  let offset = 0;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) return undefined;
    const type = latin1.decode(bytes.subarray(offset + 4, offset + 8));
    let size = view.getUint32(offset);
    let header = 8;
    if (size === 1) {
      // Tamaño de 64 bits.
      if (offset + 16 > bytes.length) return undefined;
      size = Number(view.getBigUint64(offset + 8));
      header = 16;
    } else if (size === 0) {
      size = bytes.length - offset;
    }
    if (size < header || offset + size > bytes.length) return undefined;
    boxes.push({ type, start: offset, end: offset + size });
    offset += size;
  }
  return boxes;
}

/** Etiquetas con las que los celulares y cámaras guardan la ubicación. */
const LOCATION_MARKS = ["©xyz", "loci", "com.apple.quicktime.location", "GPSLatitude", "GPSCoordinates"];

/** Mensaje si el video no se puede publicar, o `undefined` si está listo. */
export function checkMp4(bytes: Uint8Array): string | undefined {
  const boxes = topLevelBoxes(bytes);
  const moov = boxes?.find((box) => box.type === "moov");
  const mdat = boxes?.find((box) => box.type === "mdat");
  if (!boxes || boxes[0]?.type !== "ftyp" || !moov || !mdat) {
    return "El archivo no es un video MP4 válido.";
  }

  // Los datos ocultos van fuera de `mdat`, que solo tiene la imagen y el sonido.
  const metadata = boxes
    .filter((box) => box.type !== "mdat")
    .map((box) => latin1.decode(bytes.subarray(box.start, box.end)))
    .join("");
  if (LOCATION_MARKS.some((mark) => metadata.includes(mark))) {
    return "El video guarda la ubicación donde se grabó. Expórtelo sin esos datos o súbalo a YouTube.";
  }
  if (!metadata.includes("avc1")) {
    return "El video debe usar el formato H.264. Conviértalo o súbalo a YouTube.";
  }
  if (moov.start > mdat.start) {
    return 'El video no está preparado para la web. Expórtelo con la opción "Fast start" o "Optimizado para web", o súbalo a YouTube.';
  }
  return undefined;
}
