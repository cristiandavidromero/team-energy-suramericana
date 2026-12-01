import { openLocalMedia } from "@/lib/server/media-storage";

/**
 * Entrega los archivos de .local/media, solo en desarrollo. Admite partes del
 * archivo (`Range`), que los navegadores necesitan para reproducir videos.
 */
export async function GET(request: Request, { params }: RouteContext<"/medios/[file]">) {
  const media = await openLocalMedia((await params).file);
  if (!media) return new Response("No encontrado", { status: 404 });

  const { file, size, contentType } = media;
  const headers = new Headers({
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    // El nombre cambia con el contenido, así que nunca queda desactualizado.
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });

  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  const start = range ? Number(range[1]) : 0;
  const end = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    await file.close();
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  }

  headers.set("Content-Length", String(end - start + 1));
  if (range) headers.set("Content-Range", `bytes ${start}-${end}/${size}`);

  // El archivo se cierra cuando termina o se cancela la descarga.
  const stream = file.createReadStream({ start, end });
  const body = new ReadableStream<Uint8Array>({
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
  return new Response(body, { status: range ? 206 : 200, headers });
}
