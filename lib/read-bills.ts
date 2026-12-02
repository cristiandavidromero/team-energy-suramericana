import { BILL_FIELD, billContentType, checkBillLimits, detectBillFormat } from "./bill-files";
import type { FormAttachment } from "./form-email";

type BillResult = { ok: true; attachments: FormAttachment[] } | { ok: false; error: string };

/**
 * Revisa en el servidor las facturas adjuntas y las prepara para el correo.
 * No se guardan. El nombre y el tipo salen del contenido, no de lo que envía el navegador.
 */
export async function readBills(formData: FormData): Promise<BillResult> {
  const files = formData
    .getAll(BILL_FIELD)
    .filter((entry): entry is File => entry instanceof File)
    // Un campo de archivo sin usar llega vacío y sin nombre.
    .filter((file) => file.size > 0 || (file.name !== "" && file.name !== "undefined"));

  const problem = checkBillLimits(files);
  if (problem) return { ok: false, error: problem };

  const attachments: FormAttachment[] = [];
  for (const [i, file] of files.entries()) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const format = detectBillFormat(bytes);
    if (!format) {
      return { ok: false, error: "Uno de los archivos no es un PDF ni una foto JPG, PNG o WebP." };
    }
    attachments.push({
      filename: `factura-${i + 1}.${format}`,
      content: Buffer.from(bytes).toString("base64"),
      contentType: billContentType(format),
    });
  }
  return { ok: true, attachments };
}
