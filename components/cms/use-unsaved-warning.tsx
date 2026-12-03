"use client";

import { useEffect, useRef, useState } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";

/**
 * Avisa antes de salir de una página con cambios sin guardar. Dentro del panel
 * muestra un diálogo propio; al cerrar la pestaña o recargar, el navegador solo
 * permite su aviso genérico. Devuelve el diálogo: hay que mostrarlo en la página.
 */
export function useUnsavedWarning(active: boolean) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [target, setTarget] = useState<string>();

  useEffect(() => {
    if (!active) return;

    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      const newTab = event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
      if (!link?.href || link.target === "_blank" || newTab) return;
      // Los enlaces a otra parte de esta misma página no salen de ella.
      if (link.href.split("#")[0] === window.location.href.split("#")[0]) return;
      // Los enlaces externos recargan la página: ya los cubre el aviso del navegador.
      if (link.origin !== window.location.origin) return;
      event.preventDefault();
      event.stopPropagation();
      setTarget(link.pathname + link.search + link.hash);
      dialogRef.current?.showModal();
    };

    window.addEventListener("beforeunload", onUnload);
    // En la fase de captura, para responder antes que los enlaces de Next.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);

  const stay = () => dialogRef.current?.close();
  const leave = () => {
    dialogRef.current?.close();
    if (target) router.push(target as Route);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="sin-guardar-titulo"
      aria-describedby="sin-guardar-texto"
      onClick={(event) => {
        // Un clic fuera del recuadro es lo mismo que «Seguir editando».
        if (event.target === dialogRef.current) stay();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-xl border border-border bg-card p-0 text-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-[2px]"
    >
      <div className="border-t-4 border-sun-500 p-6 sm:p-7">
        <h2 id="sin-guardar-titulo" className="font-heading text-xl font-semibold">
          Tiene cambios sin guardar
        </h2>
        <p id="sin-guardar-texto" className="mt-3 leading-relaxed text-muted-foreground">
          Si sale ahora, se pierden los cambios que todavía no ha guardado. Para conservarlos, siga editando y pulse
          «Guardar».
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={leave}>
            Salir sin guardar
          </Button>
          <Button type="button" autoFocus onClick={stay}>
            Seguir editando
          </Button>
        </div>
      </div>
    </dialog>
  );
}
