import { inflateSync } from "node:zlib";

// Revisión de los PDF antes de entregarlos. No es un antivirus: busca las
// funciones que un plano o un certificado no necesita. Si una parte no se puede
// revisar, el archivo se rechaza.

/** Funciones que pueden ejecutar algo, abrir otros archivos o enviar datos. */
const ACTIVE = [
  "JavaScript",
  "JS",
  "Launch",
  "EmbeddedFile",
  "EmbeddedFiles",
  "RichMedia",
  "XFA",
  "SubmitForm",
  "ImportData",
  "GoToE",
  "Movie",
  "Sound",
  "Rendition",
];
const ACTIVE_NAME = new RegExp(`/(?:${ACTIVE.join("|")})(?![A-Za-z0-9_.+-])`);

/** Límite de lo que se descomprime, para que un archivo pequeño no agote la memoria. */
const MAX_INFLATED = 50 * 1024 * 1024;

/** En un PDF, "/J#53" es otra forma de escribir "/JS". */
const decodeNames = (text: string) =>
  text.replace(/#([0-9a-fA-F]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));

const hasActiveContent = (text: string) => ACTIVE_NAME.test(decodeNames(text));

/** Motivo para rechazar el PDF, o `undefined` si pasó la revisión. */
export function checkPdf(bytes: Uint8Array): string | undefined {
  const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = buffer.toString("latin1");
  if (!/^%PDF-[12]\.\d/.test(text)) return "No es un PDF válido.";
  if (!text.slice(-2048).includes("%%EOF")) return "El PDF está incompleto.";

  // Lo que está fuera de los bloques de datos se revisa directamente. Dentro de
  // ellos hay fotos y fuentes, que podrían contener esas letras por casualidad.
  let outside = "";
  let inflated = 0;
  let position = 0;
  const opening = /\bstream(?:\r\n|\n|\r)/g;
  for (;;) {
    opening.lastIndex = position;
    const match = opening.exec(text);
    if (!match) {
      outside += text.slice(position);
      break;
    }
    const keyword = match.index;
    const start = keyword + match[0].length;
    const end = text.indexOf("endstream", start);
    if (end === -1) return "El PDF está dañado.";

    const before = text.slice(position, keyword);
    outside += `${before}\n`;

    // Los objetos comprimidos también tienen instrucciones: se descomprimen y se revisan.
    const header = decodeNames(before.slice(before.lastIndexOf(" obj") + 1));
    if (/\/ObjStm(?![A-Za-z0-9])/.test(header)) {
      const onlyFlate = /\/Filter\s*(?:\/FlateDecode|\[\s*\/FlateDecode\s*\])/.test(header);
      if (!onlyFlate || /\/DecodeParms/.test(header)) return "No pudimos revisar una parte del PDF.";
      try {
        const content = inflateSync(buffer.subarray(start, end), { maxOutputLength: MAX_INFLATED - inflated });
        inflated += content.length;
        if (hasActiveContent(content.toString("latin1"))) return "El PDF tiene contenido activo o archivos adjuntos.";
      } catch {
        return "No pudimos revisar una parte del PDF.";
      }
    }
    position = end + "endstream".length;
  }

  const visible = decodeNames(outside);
  if (/\/Encrypt(?![A-Za-z0-9])/.test(visible)) return "El PDF está protegido con contraseña o permisos.";
  if (ACTIVE_NAME.test(visible)) return "El PDF tiene contenido activo o archivos adjuntos.";
  return undefined;
}
