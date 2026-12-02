import { handleApiResponse } from "@/lib/server/api";
import { streamFile } from "@/lib/server/file-stream";
import { openProjectFile } from "@/lib/server/project-files";

/** Entrega un archivo privado. El servicio comprueba el acceso y registra la entrega. */
export async function GET(request: Request, { params }: RouteContext<"/api/v1/files/[id]">) {
  const response = await handleApiResponse(request, async (actor) => {
    const { file, name, contentType, bytes } = await openProjectFile(actor, (await params).id);
    // Las fotos se ven en la página. Los PDF siempre se descargan: nunca se abren en nuestro dominio.
    const disposition = contentType.startsWith("image/") ? "inline" : "attachment";
    return new Response(streamFile(file), {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(bytes),
        "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeFileName(name)}`,
        "Cache-Control": "private, no-store",
        // next.config.ts agrega `nosniff` y la regla que impide ejecutar contenido.
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  });
  // Si la sesión terminó, al abrir el enlace se muestra el ingreso.
  if (response.status === 401 && request.headers.get("sec-fetch-dest") === "document") {
    return new Response(null, { status: 303, headers: { Location: "/acceso", "Cache-Control": "private, no-store" } });
  }
  return response;
}

/** `encodeURIComponent` deja pasar algunos caracteres que este encabezado no admite. */
function encodeFileName(name: string) {
  return encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}
