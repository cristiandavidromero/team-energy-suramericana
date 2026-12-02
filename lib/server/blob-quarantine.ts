import "server-only";

import { del, get, list } from "@vercel/blob";

import { ServiceError } from "./errors";

// Cuarentena de las subidas directas, común al almacén privado (archivos de los
// clientes) y al público (videos de la biblioteca). El navegador sube el archivo
// a la cuarentena; el servidor lo lee, lo revisa y lo guarda en su lugar final.

type TakeOptions = {
  token: string;
  access: "public" | "private";
  maxBytes: number;
  /** Mensaje si el archivo pesa más de la cuenta. */
  tooBig: string;
};

/** Lee un archivo de la cuarentena y lo borra de allí, pase lo que pase. */
export async function takeFromQuarantine(pathname: string, { token, access, maxBytes, tooBig }: TakeOptions): Promise<Uint8Array> {
  try {
    const result = await get(pathname, { access, token, useCache: false });
    if (!result || result.statusCode !== 200) throw new ServiceError("datos_invalidos", "No encontramos el archivo subido. Súbalo de nuevo.");
    if (result.blob.size > maxBytes) {
      await result.stream.cancel();
      throw new ServiceError("datos_invalidos", tooBig);
    }
    const reader = result.stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ServiceError("datos_invalidos", tooBig);
      }
      chunks.push(value);
    }
    return new Uint8Array(Buffer.concat(chunks));
  } finally {
    await del(pathname, { token }).catch(() => {});
  }
}

/** Borra lo que quedó en la carpeta sin terminar de subirse. Devuelve cuántos borró. */
export async function removeStaleFrom(token: string | undefined, prefix: string, olderThan: Date) {
  if (!token) return 0;
  let removed = 0;
  let cursor: string | undefined;
  do {
    const page = await list({ prefix, token, cursor, limit: 1000 });
    const stale = page.blobs.filter((blob) => blob.uploadedAt < olderThan).map((blob) => blob.pathname);
    if (stale.length) await del(stale, { token });
    removed += stale.length;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return removed;
}
