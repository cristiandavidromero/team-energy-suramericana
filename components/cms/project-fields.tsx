"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { LibraryItem } from "@/lib/cms/library-item";
import { MAX_SPECS, powerUnits, projectKinds, projectStatuses } from "@/lib/cms/project-data";
import { moveItem, parsePower, slugify, type ProjectDraft } from "@/lib/cms/project-form";
import { formatPower, kindLabel, statusLabel } from "@/lib/projects";

import { Choice, EditorSection, fieldId, focusLater, RowButtons, TextInput } from "./editor-fields";
import { GalleryField } from "./gallery-field";
import { VideoField } from "./video-field";

type ProjectFieldsProps = {
  draft: ProjectDraft;
  onChange: (update: (draft: ProjectDraft) => ProjectDraft) => void;
  library: LibraryItem[];
  canUpload: boolean;
  /** Dirección que ve el público, si ya se publicó. */
  publicSlug: string | null;
};

const unitLabel = { kW: "kW", kWp: "kWp" } as const;

/** Todos los datos de un proyecto. */
export function ProjectFields({ draft, onChange, library, canUpload, publicSlug }: ProjectFieldsProps) {
  // Lo que se sube desde el editor, hasta que la página traiga la biblioteca al día.
  const [uploaded, setUploaded] = useState<LibraryItem[]>([]);
  const known = new Set(library.map((item) => item.id));
  const items = [...uploaded.filter((item) => !known.has(item.id)), ...library];
  const addUploaded = (item: LibraryItem) =>
    setUploaded((current) => [item, ...current.filter((other) => other.id !== item.id)]);

  function set<K extends keyof ProjectDraft>(key: K, value: ProjectDraft[K]) {
    onChange((current) => ({ ...current, [key]: value }));
  }
  function update<K extends keyof ProjectDraft>(key: K, change: (value: ProjectDraft[K]) => ProjectDraft[K]) {
    onChange((current) => ({ ...current, [key]: change(current[key]) }));
  }

  const power = parsePower(draft.power);
  const shown = power ? formatPower({ power, powerUnit: draft.powerUnit }) : undefined;
  const specsId = fieldId("specs");

  return (
    <div className="flex max-w-3xl flex-col gap-12">
      <EditorSection title="Información principal">
        <TextInput
          id={fieldId("name")}
          label="Nombre"
          value={draft.name}
          maxLength={120}
          onChange={(name) => set("name", name)}
          onBlur={() => onChange((current) => (current.slug ? current : { ...current, slug: slugify(current.name) }))}
        />
        <TextInput
          id={fieldId("slug")}
          label="Dirección de la página"
          value={draft.slug}
          maxLength={80}
          help={
            publicSlug && draft.slug !== publicSlug
              ? `Al publicar, /proyectos/${publicSlug} llevará a la dirección nueva.`
              : `La página estará en /proyectos/${draft.slug || "nombre-del-proyecto"}. Use minúsculas, números y guiones.`
          }
          onChange={(slug) => set("slug", slug)}
        />
        <Choice
          id={fieldId("status")}
          legend="Estado del proyecto"
          options={projectStatuses}
          labels={statusLabel}
          value={[draft.status]}
          onChange={([status]) => set("status", status)}
        />
        <Choice
          id={fieldId("kinds")}
          legend="Tipo de proyecto (opcional)"
          help={
            draft.kinds.length > 1
              ? `En la placa se muestra "${kindLabel[draft.kinds[0]]}". Para cambiarlo, desmarque todos y marque primero el que quiere mostrar.`
              : "Puede marcar varios. El primero que marque se muestra en la placa."
          }
          options={projectKinds}
          labels={kindLabel}
          multiple
          value={draft.kinds}
          onChange={(kinds) => set("kinds", kinds)}
        />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={draft.featured}
            onChange={(event) => set("featured", event.target.checked)}
            className="size-4 accent-sun-500"
          />
          Destacar en la página de Inicio
        </label>
      </EditorSection>

      <EditorSection title="Ficha técnica">
        <div className="grid gap-7 sm:grid-cols-2">
          <TextInput
            id={fieldId("power")}
            label="Potencia"
            value={draft.power}
            inputMode="decimal"
            maxLength={16}
            error={
              power === undefined ? "Escriba un número mayor que 0, con coma para los decimales. Ejemplo: 5,68." : undefined
            }
            help={shown ? `Se mostrará como ${shown.value} ${shown.unit}.` : "Use coma para los decimales."}
            onChange={(value) => set("power", value)}
          />
          <Choice
            id={fieldId("powerUnit")}
            legend="Unidad"
            help="kWp: potencia de los paneles. kW: potencia de los inversores o de la planta."
            options={powerUnits}
            labels={unitLabel}
            value={[draft.powerUnit]}
            onChange={([unit]) => set("powerUnit", unit)}
          />
        </div>
        <TextInput
          id={fieldId("scope")}
          label="Alcance: qué hizo Team Energy"
          value={draft.scope}
          maxLength={1200}
          multiline
          onChange={(scope) => set("scope", scope)}
        />
        <TextInput
          id={fieldId("details")}
          label="Equipos (opcional)"
          value={draft.details}
          maxLength={1200}
          multiline
          onChange={(details) => set("details", details)}
        />

        <div>
          <h4 className="font-medium">Otros datos técnicos (opcional)</h4>
          <p className="mt-1 text-sm text-muted-foreground">
            Por ejemplo, un dato llamado Inversores y su valor. Use solo datos comprobados.
          </p>
          {draft.specs.length > 0 && (
            <ol className="mt-4 divide-y divide-border border-y border-border">
              {draft.specs.map((spec, index) => {
                const id = `${specsId}-${index}`;
                const change = (value: Partial<typeof spec>) =>
                  update("specs", (specs) => specs.map((row, i) => (i === index ? { ...row, ...value } : row)));
                return (
                  <li key={index} className="grid gap-4 py-5 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
                    <TextInput
                      id={id}
                      label={`Nombre del dato ${index + 1}`}
                      value={spec.label}
                      maxLength={80}
                      onChange={(label) => change({ label })}
                    />
                    <TextInput
                      id={`${id}-valor`}
                      label={`Valor del dato ${index + 1}`}
                      value={spec.value}
                      maxLength={200}
                      onChange={(value) => change({ value })}
                    />
                    <RowButtons
                      subject={`el dato ${index + 1}`}
                      index={index}
                      total={draft.specs.length}
                      onMove={(to) => {
                        update("specs", (specs) => moveItem(specs, index, to));
                        focusLater(`${specsId}-${to}`);
                      }}
                      onRemove={() => {
                        update("specs", (specs) => specs.filter((_, i) => i !== index));
                        focusLater(specsId);
                      }}
                    />
                  </li>
                );
              })}
            </ol>
          )}
          <Button
            type="button"
            id={specsId}
            variant="outline"
            className="mt-4"
            disabled={draft.specs.length >= MAX_SPECS}
            onClick={() => {
              update("specs", (specs) => [...specs, { label: "", value: "" }]);
              focusLater(`${specsId}-${draft.specs.length}`);
            }}
          >
            Agregar un dato
          </Button>
        </div>
      </EditorSection>

      <EditorSection
        title="Galería"
        help="Use solo fotos que sean de este proyecto. Se muestran en este orden y la descripción ayuda a quienes usan lector de pantalla."
      >
        <GalleryField
          value={draft.gallery}
          onChange={(change) => update("gallery", change)}
          library={items}
          canUpload={canUpload}
          onUploaded={addUploaded}
        />
        <TextInput
          id={fieldId("galleryNote")}
          label="Nota de la galería (opcional)"
          help="Si son renders del diseño, indíquelo aquí."
          value={draft.galleryNote}
          maxLength={300}
          onChange={(note) => set("galleryNote", note)}
        />
      </EditorSection>

      <EditorSection title="Video">
        <VideoField
          value={draft.video}
          onChange={(change) => update("video", change)}
          library={items}
          canUpload={canUpload}
          onUploaded={addUploaded}
        />
      </EditorSection>
    </div>
  );
}
