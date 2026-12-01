"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DIAGRAM_PREFIX, markdownIssues, PHOTO_PREFIX, type DiagramName } from "@/lib/cms/markdown";
import { youtubeId } from "@/lib/youtube";

import type { EditorContext } from "./content-fields";
import { focusLater, TextInput } from "./editor-fields";
import { MediaPicker } from "./media-picker";

const diagrams: Record<DiagramName, { label: string; alt: string }> = {
  sistema: { label: "Partes de un sistema", alt: "Recorrido de la energía solar por las partes del sistema" },
  "dia-solar": { label: "Un día de energía solar", alt: "Producción y consumo de energía solar durante un día" },
  tipos: { label: "Tipos de sistema", alt: "Comparación de los tipos de sistemas solares" },
};

type Panel = "foto" | "video" | "diagrama";

type MarkdownInputProps = {
  id: string;
  label: string;
  value: string;
  maxLength: number;
  onChange: (update: (value: string) => string) => void;
  context: EditorContext;
};

/** Texto con formato Markdown, con botones para agregar lo que el sitio puede mostrar. */
export function MarkdownInput({ id, label, value, maxLength, onChange, context }: MarkdownInputProps) {
  const [panel, setPanel] = useState<Panel>();
  const [video, setVideo] = useState({ url: "", alt: "" });
  // Si todavía no se ha usado el texto, lo nuevo va al final.
  const used = useRef(false);
  const issues = value ? markdownIssues(value) : [];
  const validVideo = youtubeId(video.url) !== undefined && video.alt.trim() !== "";

  /** Agrega una línea aparte, sin cortar el párrafo donde está el cursor. */
  function insert(block: string) {
    // El cuadro de texto recuerda el lugar del cursor aunque pierda el foco.
    const box = document.getElementById(id);
    const cursor = used.current && box instanceof HTMLTextAreaElement ? box.selectionEnd : undefined;
    onChange((text) => {
      const at = Math.min(cursor ?? text.length, text.length);
      const lineEnd = text.indexOf("\n", at);
      const end = lineEnd === -1 ? text.length : lineEnd;
      const before = text.slice(0, end).trimEnd();
      const after = text.slice(end).trimStart();
      return [before, block, after].filter(Boolean).join("\n\n");
    });
    setPanel(undefined);
    focusLater(id);
  }

  const image = (alt: string, src: string) => `![${alt.replace(/[[\]\n]/g, " ").trim()}](${src})`;
  const panelButton = (name: Panel, text: string) => (
    <Button
      type="button"
      variant="outline"
      aria-expanded={panel === name}
      onClick={() => setPanel(panel === name ? undefined : name)}
    >
      {text}
    </Button>
  );

  return (
    <div
      className="flex flex-col gap-4"
      onFocus={(event) => {
        if (event.target.id === id) used.current = true;
      }}
    >
      <TextInput
        id={id}
        label={label}
        value={value}
        maxLength={maxLength}
        multiline
        className="max-h-[70vh] min-h-72"
        error={issues.length > 0 ? `${issues.join(". ")}.` : undefined}
        help="Separe los párrafos con una línea en blanco. Use ## para un subtítulo, **dos asteriscos** para la negrita, - para una lista y [texto](https://enlace) para un enlace."
        onChange={(next) => onChange(() => next)}
      />
      <div className="flex flex-wrap gap-3">
        {panelButton("foto", "Agregar una foto")}
        {panelButton("video", "Agregar un video de YouTube")}
        {panelButton("diagrama", "Agregar un diagrama")}
      </div>

      {panel === "foto" && (
        <MediaPicker
          kind="imagen"
          items={context.library.filter((item) => item.kind === "imagen" && !item.archived)}
          canUpload={context.canUpload}
          onPick={(item) => insert(image(item.defaultAlt || item.name, `${PHOTO_PREFIX}${item.id}`))}
          onUploaded={context.onUploaded}
          onClose={() => {
            setPanel(undefined);
            focusLater(id);
          }}
        />
      )}

      {panel === "video" && (
        <div role="group" aria-label="Video de YouTube" className="flex flex-col gap-5 rounded-md border border-border p-5">
          <TextInput
            id={`${id}-video`}
            label="Enlace de YouTube"
            type="url"
            value={video.url}
            maxLength={200}
            error={video.url && !youtubeId(video.url) ? "Pegue el enlace de un video de YouTube." : undefined}
            onChange={(url) => setVideo((current) => ({ ...current, url }))}
          />
          <TextInput
            id={`${id}-video-titulo`}
            label="Título del video"
            value={video.alt}
            maxLength={120}
            onChange={(alt) => setVideo((current) => ({ ...current, alt }))}
          />
          <div>
            <Button
              type="button"
              disabled={!validVideo}
              onClick={() => {
                insert(image(video.alt, video.url));
                setVideo({ url: "", alt: "" });
              }}
            >
              Agregar el video
            </Button>
          </div>
        </div>
      )}

      {panel === "diagrama" && (
        <div role="group" aria-label="Diagramas" className="flex flex-wrap gap-3 rounded-md border border-border p-5">
          {Object.entries(diagrams).map(([name, diagram]) => (
            <Button
              key={name}
              type="button"
              variant="outline"
              onClick={() => insert(image(diagram.alt, `${DIAGRAM_PREFIX}${name}`))}
            >
              {diagram.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
