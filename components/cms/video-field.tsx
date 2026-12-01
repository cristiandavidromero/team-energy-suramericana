"use client";

import { useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import type { LibraryItem } from "@/lib/cms/library-item";
import type { ProjectData } from "@/lib/cms/project-data";

import { fieldId, focusLater, TextInput } from "./editor-fields";
import { MediaPicker } from "./media-picker";

type Video = ProjectData["video"];

type VideoFieldProps = {
  value: Video;
  onChange: (update: (video: Video) => Video) => void;
  library: LibraryItem[];
  canUpload: boolean;
  onUploaded: (item: LibraryItem) => void;
};

/** Un video de la biblioteca o de YouTube. */
export function VideoField({ value, onChange, library, canUpload, onUploaded }: VideoFieldProps) {
  const [picking, setPicking] = useState(false);
  const id = fieldId("video");

  if (!value) {
    const pick = (item: LibraryItem) => {
      // Si mientras subía el archivo se agregó otro video, se conserva ese.
      onChange((video) => video ?? { source: "archivo", assetId: item.id, title: item.name, caption: "" });
      setPicking(false);
      focusLater(`${id}-titulo`);
    };
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-3">
          <Button
            type="button"
            id={id}
            variant="outline"
            aria-expanded={picking}
            onClick={() => setPicking(!picking)}
          >
            Agregar un video de la biblioteca
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onChange(() => ({ source: "youtube", url: "", title: "", caption: "" }));
              setPicking(false);
              focusLater(`${id}-enlace`);
            }}
          >
            Agregar un video de YouTube
          </Button>
        </div>
        {picking && (
          <MediaPicker
            kind="video"
            items={library.filter((item) => item.kind === "video" && !item.archived)}
            canUpload={canUpload}
            onPick={pick}
            onUploaded={(item) => {
              onUploaded(item);
              // Si ya estaba y está archivado, hay que reactivarlo en la biblioteca.
              if (!item.archived) pick(item);
            }}
            onClose={() => {
              setPicking(false);
              focusLater(id);
            }}
          />
        )}
      </div>
    );
  }

  const item = value.source === "archivo" ? library.find((asset) => asset.id === value.assetId) : undefined;
  return (
    <div id={id} tabIndex={-1} role="group" aria-label="Video" className="flex flex-col gap-6 outline-none">
      {item && (
        <figure>
          <div className="relative aspect-video w-64 max-w-full overflow-hidden rounded-md bg-card">
            <Image src={item.preview} alt="" fill sizes="16rem" className="object-cover" />
          </div>
          <figcaption className="mt-2 text-sm text-muted-foreground">
            {item.name}
            {item.archived && " (archivado en la biblioteca)"}
          </figcaption>
        </figure>
      )}
      {value.source === "youtube" && (
        <TextInput
          id={`${id}-enlace`}
          label="Enlace de YouTube"
          help="Por ejemplo: https://youtu.be/ seguido del código del video."
          type="url"
          value={value.url}
          maxLength={200}
          onChange={(url) => onChange((video) => (video?.source === "youtube" ? { ...video, url } : video))}
        />
      )}
      <TextInput
        id={`${id}-titulo`}
        label="Título del video"
        value={value.title}
        maxLength={120}
        onChange={(title) => onChange((video) => video && { ...video, title })}
      />
      <TextInput
        id={`${id}-pie`}
        label="Texto debajo del video (opcional)"
        value={value.caption}
        maxLength={300}
        multiline
        onChange={(caption) => onChange((video) => video && { ...video, caption })}
      />
      <div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            onChange(() => null);
            focusLater(id);
          }}
        >
          Quitar el video
        </Button>
      </div>
    </div>
  );
}
