"use client";

import { useEffect } from "react";

const QUESTION = "Hay cambios sin guardar. ¿Quiere salir de esta página?";

/** Avisa antes de cerrar la pestaña o de abrir otra página con cambios sin guardar. */
export function useUnsavedWarning(active: boolean) {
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
      if (!window.confirm(QUESTION)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", onUnload);
    // En la fase de captura, para responder antes que los enlaces de Next.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
}
