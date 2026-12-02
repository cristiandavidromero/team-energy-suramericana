"use client";

import { useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";
import {
  emptyValues,
  parseDecimal,
  toFormValues,
  type AnyValues,
  type ClipRef,
  type Field,
  type Fields,
  type Path,
  type PhotoRef,
} from "@/lib/cms/fields";
import type { LibraryItem } from "@/lib/cms/library-item";
import { moveItem } from "@/lib/cms/project-form";

import { Choice, EditorSection, fieldId, focusLater, RowButtons, TextInput } from "./editor-fields";
import { MarkdownInput } from "./markdown-input";
import { MediaPicker } from "./media-picker";

// Formulario general: se arma solo con los campos de cada tipo de contenido
// (lib/cms/page-fields.ts y lib/cms/collection-fields.ts).

/** Cambia un valor a partir del actual, para no perder otros cambios. */
type Change<T = unknown> = (update: (value: T) => T) => void;

export type EditorContext = {
  library: LibraryItem[];
  canUpload: boolean;
  onUploaded: (item: LibraryItem) => void;
  /** Proyectos que se pueden enlazar. */
  projects: { slug: string; title: string }[];
};

/** Identificador de un campo. Los enlaces de "Falta para publicar" usan el mismo. */
export const pathId = (path: Path) => fieldId(path.join("-"));

const optionalLabel = (field: Field) =>
  "optional" in field && field.optional ? `${field.label} (opcional)` : field.label;

type ContentFieldsProps = {
  fields: Fields;
  value: AnyValues;
  onChange: Change<AnyValues>;
  context: EditorContext;
  /** Al salir del nombre o del título. */
  onTitleBlur?: () => void;
};

/** Todos los campos de un contenido. Los grupos y las listas van en secciones. */
export function ContentFields({ fields, value, onChange, context, onTitleBlur }: ContentFieldsProps) {
  const entries = Object.entries(fields);
  const isSection = ([, field]: [string, Field]) => field.kind === "group" || field.kind === "list";
  const simple = entries.filter((entry) => !isSection(entry));

  const render = ([key, field]: [string, Field]) => (
    <FieldInput
      key={key}
      field={field}
      path={[key]}
      value={value[key]}
      onChange={(update) => onChange((current) => ({ ...current, [key]: update(current[key]) }))}
      context={context}
      onBlur={key === "titulo" || key === "nombre" ? onTitleBlur : undefined}
    />
  );

  return (
    <div className="flex max-w-3xl flex-col gap-12">
      {simple.length > 0 && <EditorSection title="Información principal">{simple.map(render)}</EditorSection>}
      {entries.filter(isSection).map((entry) => (
        <EditorSection key={entry[0]} title={optionalLabel(entry[1])} help={entry[1].help}>
          {render(entry)}
        </EditorSection>
      ))}
    </div>
  );
}

type FieldInputProps = {
  field: Field;
  path: Path;
  value: unknown;
  onChange: Change;
  context: EditorContext;
  onBlur?: () => void;
};

function FieldInput({ field, path, value, onChange, context, onBlur }: FieldInputProps) {
  const id = pathId(path);
  const label = optionalLabel(field);
  const set = (next: unknown) => onChange(() => next);

  switch (field.kind) {
    case "text":
      return (
        <TextInput
          id={id}
          label={label}
          help={field.help}
          value={value as string}
          maxLength={field.max}
          multiline={field.multiline}
          onBlur={onBlur}
          onChange={set}
        />
      );
    case "markdown":
      return (
        <MarkdownInput
          id={id}
          label={label}
          value={value as string}
          maxLength={field.max}
          onChange={onChange as Change<string>}
          context={context}
        />
      );
    case "number": {
      const text = value as string;
      const number = parseDecimal(text);
      const outside = typeof number === "number" && (number < field.min || number > field.max);
      const range = `${formatNumber(field.min)} y ${formatNumber(field.max)}`;
      return (
        <TextInput
          id={id}
          label={field.unit ? `${label}, en ${field.unit}` : label}
          help={typeof number === "number" ? `${field.help ? `${field.help} ` : ""}Valor: ${formatNumber(number)}.` : field.help}
          error={
            number === undefined
              ? "Use solo números, con punto para los miles y coma para los decimales."
              : outside
                ? `Debe estar entre ${range}.`
                : field.integer && typeof number === "number" && !Number.isInteger(number)
                  ? "Use un número entero."
                  : undefined
          }
          value={text}
          inputMode="decimal"
          maxLength={24}
          onChange={set}
        />
      );
    }
    case "date":
      return <TextInput id={id} label={label} help={field.help} type="date" value={value as string} onChange={set} />;
    case "flag":
      return (
        <label className="flex min-h-11 items-center gap-3">
          <input
            id={id}
            type="checkbox"
            checked={value as boolean}
            onChange={(event) => set(event.target.checked)}
            className="size-4 accent-sun-500"
          />
          {label}
        </label>
      );
    case "choice": {
      const labels: Record<string, string> = field.optional ? { "": "Ninguno", ...field.options } : field.options;
      return (
        <Choice
          id={id}
          legend={label}
          help={field.help}
          options={Object.keys(labels)}
          labels={labels}
          value={[value as string]}
          onChange={([next]) => set(next)}
        />
      );
    }
    case "choices":
      return (
        <Choice
          id={id}
          legend={label}
          help={field.help}
          options={Object.keys(field.options)}
          labels={field.options}
          multiple
          value={value as string[]}
          onChange={set}
        />
      );
    case "project":
      return <ProjectInput id={id} label={label} help={field.help} value={value as string} onChange={set} projects={context.projects} />;
    case "photo":
    case "clip":
      return (
        <MediaInput
          id={id}
          label={label}
          help={field.help}
          kind={field.kind === "photo" ? "imagen" : "video"}
          value={value as PhotoRef | ClipRef | null}
          onChange={onChange as Change<PhotoRef | ClipRef | null>}
          context={context}
        />
      );
    case "texts":
      return <TextsInput field={field} path={path} value={value as string[]} onChange={onChange as Change<string[]>} />;
    case "list":
      return (
        <ListInput field={field} path={path} value={value as AnyValues[]} onChange={onChange as Change<AnyValues[]>} context={context} />
      );
    case "group": {
      const fields = (
        <NestedFields fields={field.fields} path={path} value={value as AnyValues} onChange={onChange as Change<AnyValues>} context={context} />
      );
      // Los grupos principales ya tienen su sección.
      if (path.length === 1) {
        return (
          <div id={id} tabIndex={-1} role="group" aria-label={field.label} className="flex flex-col gap-7 outline-none">
            {fields}
          </div>
        );
      }
      return (
        <fieldset id={id} tabIndex={-1} className="rounded-md border border-border p-5 outline-none">
          <legend className="px-2 font-medium">{label}</legend>
          {field.help && <p className="mb-5 text-sm text-muted-foreground">{field.help}</p>}
          <div className="flex flex-col gap-7">{fields}</div>
        </fieldset>
      );
    }
  }
}

const numberFormat = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 10 });
const formatNumber = (value: number) => numberFormat.format(value);

type NestedFieldsProps = {
  fields: Fields;
  path: Path;
  value: AnyValues;
  onChange: Change<AnyValues>;
  context: EditorContext;
};

function NestedFields({ fields, path, value, onChange, context }: NestedFieldsProps) {
  return Object.entries(fields).map(([key, field]) => (
    <FieldInput
      key={key}
      field={field}
      path={[...path, key]}
      value={value[key]}
      onChange={(update) => onChange((current) => ({ ...current, [key]: update(current[key]) }))}
      context={context}
    />
  ));
}

/* ---------- Proyecto ---------- */

type ProjectInputProps = {
  id: string;
  label: string;
  help?: string;
  value: string;
  onChange: (value: string) => void;
  projects: EditorContext["projects"];
};

function ProjectInput({ id, label, help, value, onChange, projects }: ProjectInputProps) {
  const known = projects.some((project) => project.slug === value);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-describedby={help ? `${id}-ayuda` : undefined}
        className="h-11 rounded-md border border-input bg-card px-3.5 text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <option value="">Ninguno</option>
        {/* Cambió de dirección o está oculto: se conserva hasta que la persona elija otro. */}
        {value && !known && <option value={value}>{value} (no está visible con esta dirección)</option>}
        {projects.map((project) => (
          <option key={project.slug} value={project.slug}>
            {project.title}
          </option>
        ))}
      </select>
      {help && (
        <p id={`${id}-ayuda`} className="text-sm text-muted-foreground">
          {help}
        </p>
      )}
    </div>
  );
}

/* ---------- Foto o video ---------- */

type MediaInputProps = {
  id: string;
  label: string;
  help?: string;
  kind: LibraryItem["kind"];
  value: PhotoRef | ClipRef | null;
  onChange: Change<PhotoRef | ClipRef | null>;
  context: EditorContext;
};

function MediaInput({ id, label, help, kind, value, onChange, context }: MediaInputProps) {
  const [picking, setPicking] = useState(false);
  const item = value ? context.library.find((asset) => asset.id === value.assetId) : undefined;
  const image = kind === "imagen";
  const noun = image ? "foto" : "video";

  return (
    <div role="group" aria-labelledby={`${id}-titulo`} className="flex flex-col gap-4">
      <div>
        <p id={`${id}-titulo`} className="text-sm font-medium">
          {label}
        </p>
        {help && <p className="mt-1 text-sm text-muted-foreground">{help}</p>}
      </div>

      {value && (
        <div className="grid gap-4 sm:grid-cols-[9rem_1fr] sm:items-start">
          <div className="relative aspect-[4/3] w-36 overflow-hidden rounded-md bg-navy-900">
            {item && <Image src={item.preview} alt="" fill sizes="9rem" className="object-contain" />}
          </div>
          {"alt" in value ? (
            <TextInput
              id={`${id}-alt`}
              label="Qué se ve en la foto"
              help={item?.archived ? `${item.name} (archivada en la biblioteca)` : item?.name}
              value={value.alt}
              maxLength={250}
              onChange={(alt) => onChange((current) => (current && "alt" in current ? { ...current, alt } : current))}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              {item?.name}
              {item?.archived && " (archivado en la biblioteca)"}
            </p>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          id={id}
          variant="outline"
          aria-expanded={picking}
          aria-describedby={`${id}-titulo`}
          onClick={() => setPicking(!picking)}
        >
          {value ? `Cambiar ${noun}` : `Elegir ${noun}`}
        </Button>
        {value && (
          <Button
            type="button"
            variant="ghost"
            aria-describedby={`${id}-titulo`}
            onClick={() => {
              onChange(() => null);
              focusLater(id);
            }}
          >
            Quitar {noun}
          </Button>
        )}
      </div>

      {picking && (
        <MediaPicker
          kind={kind}
          items={context.library.filter((asset) => asset.kind === kind && !asset.archived && asset.id !== value?.assetId)}
          canUpload={context.canUpload}
          onPick={(picked) => {
            onChange(() => (image ? { assetId: picked.id, alt: picked.defaultAlt } : { assetId: picked.id }));
            setPicking(false);
            focusLater(image ? `${id}-alt` : id);
          }}
          // No se agrega sola: mientras subía, la persona pudo cambiar el orden de la lista.
          onUploaded={context.onUploaded}
          onClose={() => {
            setPicking(false);
            focusLater(id);
          }}
        />
      )}
    </div>
  );
}

/* ---------- Listas ---------- */

type TextsInputProps = {
  field: Extract<Field, { kind: "texts" }>;
  path: Path;
  value: string[];
  onChange: Change<string[]>;
};

function TextsInput({ field, path, value, onChange }: TextsInputProps) {
  const id = pathId(path);
  const rowId = (index: number) => pathId([...path, index]);

  return (
    <div role="group" aria-label={field.label}>
      <p className="text-sm font-medium">{field.label}</p>
      {field.help && <p className="mt-1 text-sm text-muted-foreground">{field.help}</p>}
      {value.length > 0 && (
        <ol className="mt-3 flex flex-col gap-4">
          {value.map((text, index) => (
            <li key={index} className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
              <TextInput
                id={rowId(index)}
                label={`${field.item} ${index + 1}`}
                value={text}
                maxLength={field.max}
                onChange={(next) => onChange((items) => items.map((item, i) => (i === index ? next : item)))}
              />
              <RowButtons
                subject={`${field.item.toLowerCase()} ${index + 1} de ${field.label.toLowerCase()}`}
                index={index}
                total={value.length}
                onMove={(to) => {
                  onChange((items) => moveItem(items, index, to));
                  focusLater(rowId(to));
                }}
                onRemove={() => {
                  onChange((items) => items.filter((_, i) => i !== index));
                  focusLater(id);
                }}
              />
            </li>
          ))}
        </ol>
      )}
      <AddButton
        id={id}
        item={field.item}
        list={field.label}
        full={value.length >= field.maxItems}
        max={field.maxItems}
        onAdd={() => {
          onChange((items) => [...items, ""]);
          focusLater(rowId(value.length));
        }}
      />
    </div>
  );
}

type ListInputProps = {
  field: Extract<Field, { kind: "list" }>;
  path: Path;
  value: AnyValues[];
  onChange: Change<AnyValues[]>;
  context: EditorContext;
};

function ListInput({ field, path, value, onChange, context }: ListInputProps) {
  const id = pathId(path);
  const rowId = (index: number) => pathId([...path, index]);
  // Las listas principales ya tienen su sección.
  const nested = path.length > 1;

  return (
    <div role="group" aria-label={field.label}>
      {nested && <p className="font-medium">{field.label}</p>}
      {nested && field.help && <p className="mt-1 text-sm text-muted-foreground">{field.help}</p>}
      {value.length > 0 && (
        <ol className="mt-3 flex flex-col gap-6">
          {value.map((item, index) => (
            <li key={index}>
              <fieldset
                id={rowId(index)}
                tabIndex={-1}
                className="rounded-md border border-border p-5 outline-none focus-visible:border-ring"
              >
                <legend className="px-2 font-medium">
                  {field.item} {index + 1}
                </legend>
                <div className="mb-4 flex justify-end">
                  <RowButtons
                    subject={`${field.item.toLowerCase()} ${index + 1} de ${field.label.toLowerCase()}`}
                    index={index}
                    total={value.length}
                    onMove={(to) => {
                      onChange((items) => moveItem(items, index, to));
                      focusLater(rowId(to));
                    }}
                    onRemove={() => {
                      onChange((items) => items.filter((_, i) => i !== index));
                      focusLater(id);
                    }}
                  />
                </div>
                <div className="flex flex-col gap-7">
                  <NestedFields
                    fields={field.fields}
                    path={[...path, index]}
                    value={item}
                    onChange={(update) => onChange((items) => items.map((row, i) => (i === index ? update(row) : row)))}
                    context={context}
                  />
                </div>
              </fieldset>
            </li>
          ))}
        </ol>
      )}
      <AddButton
        id={id}
        item={field.item}
        list={field.label}
        full={value.length >= field.maxItems}
        max={field.maxItems}
        onAdd={() => {
          const empty = toFormValues(field.fields, emptyValues(field.fields) as AnyValues);
          onChange((items) => [...items, empty]);
          focusLater(rowId(value.length));
        }}
      />
    </div>
  );
}

type AddButtonProps = { id: string; item: string; list: string; full: boolean; max: number; onAdd: () => void };

function AddButton({ id, item, list, full, max, onAdd }: AddButtonProps) {
  return (
    <div className="mt-4">
      <Button type="button" id={id} variant="outline" disabled={full} aria-label={`Agregar: ${item.toLowerCase()}, en ${list}`} onClick={onAdd}>
        Agregar: {item.toLowerCase()}
      </Button>
      {full && <p className="mt-2 text-sm text-muted-foreground">Ya llegó al máximo de {max}.</p>}
    </div>
  );
}
