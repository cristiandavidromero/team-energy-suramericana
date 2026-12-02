import "server-only";

import type { FileHandle } from "node:fs/promises";

/** Envía un archivo por partes. Se cierra cuando termina o se cancela la descarga. */
export function streamFile(file: FileHandle, range: { start?: number; end?: number } = {}) {
  const stream = file.createReadStream(range);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      stream.on("data", (chunk) => {
        controller.enqueue(new Uint8Array(chunk as Buffer));
        if ((controller.desiredSize ?? 0) <= 0) stream.pause();
      });
      stream.on("end", () => controller.close());
      stream.on("error", (error) => controller.error(error));
    },
    pull() {
      stream.resume();
    },
    cancel() {
      stream.destroy();
    },
  });
}
