"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "lucide-react";

import { cn } from "@/lib/utils";

// Modo de visualización del panel: oscuro (el de siempre) o claro. Cada
// persona lo elige y queda guardado en su navegador. El contenido del panel
// (<main id="contenido">) lleva `data-panel-theme`; los colores están en
// app/globals.css.

export type PanelTheme = "dark" | "light";

const STORAGE_KEY = "team-energy-panel-tema";
const CHANGE_EVENT = "team-energy-panel-tema";

/**
 * Se ejecuta antes de mostrar el contenido, para que no aparezca oscuro y
 * cambie de golpe. Va en el layout del panel, dentro de <main>.
 */
export const panelThemeScript = `try{if(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})==="light")document.currentScript.parentElement.dataset.panelTheme="light"}catch(e){}`;

function read(): PanelTheme {
  try {
    return localStorage.getItem(STORAGE_KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function apply(theme: PanelTheme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Sin almacenamiento (modo privado estricto): cambia solo mientras la página esté abierta.
  }
  const main = document.getElementById("contenido");
  if (main) {
    if (theme === "light") main.dataset.panelTheme = "light";
    else delete main.dataset.panelTheme;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

const options: { value: PanelTheme; label: string; Icon: typeof SunIcon }[] = [
  { value: "dark", label: "Oscuro", Icon: MoonIcon },
  { value: "light", label: "Claro", Icon: SunIcon },
];

/** Selector «Oscuro / Claro» de la barra lateral. */
export function PanelThemeSwitch({ className }: { className?: string }) {
  const theme = useSyncExternalStore(subscribe, read, () => "dark" as const);

  return (
    <div role="group" aria-labelledby="modo-panel" className={cn("flex flex-col gap-2", className)}>
      <p id="modo-panel" className="text-xs font-medium text-white/55">
        Modo de visualización
      </p>
      <div className="grid grid-cols-2 gap-1 rounded-md border border-white/12 bg-white/[0.04] p-1">
        {options.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={theme === value}
            onClick={() => apply(value)}
            className="inline-flex min-h-9 items-center justify-center gap-2 rounded-sm px-3 text-sm font-medium text-white/70 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-sun-500 aria-pressed:bg-white/12 aria-pressed:text-white"
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
