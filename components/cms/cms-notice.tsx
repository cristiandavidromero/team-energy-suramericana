import { usesCms } from "@/lib/server/site-content";

/** Aviso mientras el sitio usa los archivos en lugar del CMS. */
export function CmsNotice() {
  if (usesCms()) return null;
  return (
    <p role="note" className="mt-8 max-w-3xl rounded-md bg-sun-500/10 p-5 leading-relaxed">
      El sitio todavía no usa este panel: lo que publique aquí no se verá hasta activarlo.
    </p>
  );
}
