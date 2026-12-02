"use client";

import { useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import type { LibraryItem } from "@/lib/cms/library-item";
import { MAX_GALLERY, type ProjectData } from "@/lib/cms/project-data";
import { moveItem } from "@/lib/cms/project-form";

import { fieldId, focusLater, RowButtons, TextInput } from "./editor-fields";
import { MediaPicker } from "./media-picker";

type Gallery = ProjectData["gallery"];

type GalleryFieldProps = {
  value: Gallery;
  onChange: (update: (gallery: Gallery) => Gallery) => void;
  library: LibraryItem[];
  canUpload: boolean;
  onUploaded: (item: LibraryItem) => void;
};

const rowId = (assetId: string) => `foto-${assetId}`;

/** Agrega la foto si todavía cabe y no está. */
function addPhoto(gallery: Gallery, item: LibraryItem): Gallery {
  const full = gallery.length >= MAX_GALLERY;
  if (full || gallery.some((photo) => photo.assetId === item.id)) return gallery;
  return [...gallery, { assetId: item.id, alt: item.defaultAlt }];
}

export function GalleryField({ value, onChange, library, canUpload, onUploaded }: GalleryFieldProps) {
  const [picking, setPicking] = useState(false);
  const byId = new Map(library.map((item) => [item.id, item]));
  const used = new Set(value.map((photo) => photo.assetId));
  const full = value.length >= MAX_GALLERY;
  const addId = fieldId("gallery");

  return (
    <div className="flex flex-col gap-5">
      {value.length > 0 && (
        <ol className="divide-y divide-border border-y border-border">
          {value.map((photo, index) => {
            const item = byId.get(photo.assetId);
            const name = item?.name ?? `foto ${index + 1}`;
            return (
              <li
                key={photo.assetId}
                id={rowId(photo.assetId)}
                tabIndex={-1}
                aria-label={`${name}, foto ${index + 1} de ${value.length}`}
                className="grid gap-4 py-5 outline-none focus-visible:bg-card sm:grid-cols-[9rem_1fr_auto] sm:items-start"
              >
                <div className="relative aspect-[4/3] w-36 overflow-hidden rounded-md bg-card">
                  {item && <Image src={item.preview} alt="" fill sizes="9rem" className="object-cover" />}
                </div>
                <TextInput
                  id={`${rowId(photo.assetId)}-alt`}
                  label={`Qué se ve en la foto ${index + 1}`}
                  help={item?.archived ? `${name} (archivada en la biblioteca)` : name}
                  value={photo.alt}
                  maxLength={250}
                  onChange={(alt) =>
                    onChange((gallery) => gallery.map((row) => (row.assetId === photo.assetId ? { ...row, alt } : row)))
                  }
                />
                <RowButtons
                  subject={`la foto ${index + 1}`}
                  index={index}
                  total={value.length}
                  onMove={(to) => {
                    onChange((gallery) => moveItem(gallery, index, to));
                    focusLater(rowId(photo.assetId));
                  }}
                  onRemove={() => {
                    onChange((gallery) => gallery.filter((row) => row.assetId !== photo.assetId));
                    focusLater(addId);
                  }}
                />
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <Button
          type="button"
          id={addId}
          variant="outline"
          aria-expanded={picking}
          disabled={full}
          onClick={() => setPicking(!picking)}
        >
          Agregar fotos
        </Button>
        {full && <p className="mt-2 text-sm text-muted-foreground">La galería ya tiene el máximo de {MAX_GALLERY} fotos.</p>}
      </div>
      {picking && !full && (
        <MediaPicker
          kind="imagen"
          items={library.filter((item) => item.kind === "imagen" && !item.archived && !used.has(item.id))}
          canUpload={canUpload}
          onPick={(item) => onChange((gallery) => addPhoto(gallery, item))}
          onUploaded={(item) => {
            onUploaded(item);
            // Si ya estaba y está archivada, hay que reactivarla en la biblioteca.
            if (!item.archived) onChange((gallery) => addPhoto(gallery, item));
          }}
          onClose={() => {
            setPicking(false);
            focusLater(addId);
          }}
        />
      )}
    </div>
  );
}
