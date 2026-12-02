"use client";

import { useId, useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import { filterItems, type LibraryItem } from "@/lib/cms/library-item";

import { focusLater, TextInput } from "./editor-fields";
import { UploadPanel } from "./upload-panel";

type MediaPickerProps = {
  kind: LibraryItem["kind"];
  /** Archivos que se pueden elegir. */
  items: LibraryItem[];
  canUpload: boolean;
  onPick: (item: LibraryItem) => void;
  onUploaded: (item: LibraryItem) => void;
  onClose: () => void;
};

/** Elige un archivo de la biblioteca o sube uno nuevo, sin salir del editor. */
export function MediaPicker({ kind, items, canUpload, onPick, onUploaded, onClose }: MediaPickerProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState("");
  const visible = filterItems(items, query);

  return (
    <div
      role="group"
      aria-label={kind === "imagen" ? "Agregar fotos" : "Agregar un video"}
      className="rounded-md border border-border p-5"
    >
      <TextInput
        id={`${id}-buscar`}
        label="Buscar en la biblioteca"
        type="search"
        value={query}
        onChange={setQuery}
      />
      <p role="status" className="mt-3 text-sm text-muted-foreground">
        {picked && `Se agregó "${picked}". `}
        {visible.length === 1 ? "Hay 1 archivo para elegir." : `Hay ${visible.length} archivos para elegir.`}
      </p>
      {visible.length > 0 && (
        <ul className="mt-4 grid max-h-[28rem] grid-cols-2 gap-4 overflow-y-auto p-1 sm:grid-cols-3">
          {visible.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  setPicked(item.name);
                  onPick(item);
                  // El archivo elegido sale de la lista, y el foco se perdería.
                  focusLater(`${id}-buscar`);
                }}
                className="w-full rounded-md text-left outline-none hover:text-sun-300 focus-visible:ring-3 focus-visible:ring-ring"
              >
                <span className="relative block aspect-[4/3] overflow-hidden rounded-md bg-card">
                  <Image src={item.preview} alt="" fill sizes="14rem" className="object-cover" />
                </span>
                <span className="mt-2 block text-sm break-words">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {canUpload && (
        <details className="mt-5">
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            {kind === "imagen" ? "Subir una foto nueva" : "Subir un video nuevo"}
          </summary>
          <div className="mt-4">
            <UploadPanel kind={kind} onUploaded={onUploaded} />
          </div>
        </details>
      )}
      <Button type="button" variant="outline" className="mt-5" onClick={onClose}>
        Cerrar
      </Button>
    </div>
  );
}
