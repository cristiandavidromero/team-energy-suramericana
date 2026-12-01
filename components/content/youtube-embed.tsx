import { cn } from "@/lib/utils";

/** Video de YouTube en modo de privacidad mejorada; se carga al acercarse a él. */
export function YouTubeEmbed({ id, title, className }: { id: string; title: string; className?: string }) {
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${id}`}
      title={title}
      loading="lazy"
      allow="encrypted-media; picture-in-picture; fullscreen"
      className={cn("aspect-video w-full rounded-md border border-border", className)}
    />
  );
}
