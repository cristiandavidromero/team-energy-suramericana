import { cn } from "@/lib/utils";

/**
 * Video de YouTube en modo de privacidad mejorada; se carga al acercarse a él.
 * YouTube exige saber en qué sitio está el video (si no, muestra el error 153,
 * «Error de configuración del reproductor»). Las páginas privadas, como la
 * vista previa, no envían esa información; aquí se envía solo el dominio, nunca
 * la dirección completa.
 */
export function YouTubeEmbed({ id, title, className }: { id: string; title: string; className?: string }) {
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${id}`}
      title={title}
      loading="lazy"
      referrerPolicy="strict-origin-when-cross-origin"
      allow="encrypted-media; picture-in-picture; fullscreen"
      className={cn("aspect-video w-full rounded-md border border-border", className)}
    />
  );
}
