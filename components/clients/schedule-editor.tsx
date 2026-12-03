"use client";

import { useId, useState } from "react";

import { saveStagesAction } from "@/app/admin/client-actions";
import { fieldId, focusLater, RowButtons, TextInput } from "@/components/cms/editor-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { moveItem } from "@/lib/cms/project-form";
import { stagesFromTemplate } from "@/lib/portal/construction-template";
import {
  addDays,
  daysBetween,
  evenWeights,
  MAX_STAGES,
  overallProgress,
  responsibleLabel,
  responsibles,
  stagesSchema,
  totalWeight,
  type Stage,
} from "@/lib/portal/schedule";

import { VersionedForm } from "./versioned-form";

/** Mientras se escribe, los números son texto. */
type StageForm = Omit<Stage, "weight" | "progress"> & { weight: string; progress: string };

const toForm = (stages: Stage[]): StageForm[] =>
  stages.map((stage) => ({ ...stage, weight: String(stage.weight), progress: String(stage.progress) }));

const toNumber = (value: string) => (/^\d{1,3}$/.test(value.trim()) ? Number(value) : Number.NaN);

const toStages = (form: StageForm[]): Stage[] =>
  form.map((stage) => ({ ...stage, weight: toNumber(stage.weight), progress: toNumber(stage.progress) }));

const emptyStage = (phase: string): StageForm => ({
  id: "",
  name: "",
  phase,
  responsible: "team_energy",
  weight: "0",
  progress: "0",
  plannedStart: "",
  plannedEnd: "",
  actualStart: "",
  actualEnd: "",
});

type ScheduleEditorProps = {
  project: { id: string; version: number; stages: Stage[] };
  /** Hoy en Colombia, para proponer la fecha de inicio de la plantilla. */
  today: string;
};

/** Fases, actividades, responsables, fechas y avance de un proyecto privado. */
export function ScheduleEditor({ project, today }: ScheduleEditorProps) {
  const { id, version, stages } = project;

  return (
    <VersionedForm
      title="Actividades"
      version={version}
      current={toForm(stages)}
      fromForm={(form) => {
        const result = stagesSchema.safeParse(toStages(form));
        return result.success
          ? { data: result.data }
          : { error: result.error.issues[0]?.message ?? "Revise las actividades." };
      }}
      save={async (current, data) => {
        const result = await saveStagesAction(id, current, data);
        // Las actividades nuevas vuelven con su identificador.
        return result.ok
          ? { ok: true, data: { version: result.data.version, form: toForm(result.data.stages) } }
          : result;
      }}
    >
      {(form, onChange) => {
        const phases = [...new Set(form.map((stage) => stage.phase).filter(Boolean))];
        return (
          <>
            <Tools
              form={form}
              today={today}
              onTemplate={(start) => onChange(() => toForm(stagesFromTemplate(start)))}
              onEvenWeights={() =>
                onChange((rows) => {
                  const weights = evenWeights(rows.length);
                  return rows.map((row, index) => ({ ...row, weight: String(weights[index]) }));
                })
              }
            />
            <Totals stages={toStages(form)} />
            <datalist id={PHASES_ID}>
              {phases.map((phase) => (
                <option key={phase} value={phase} />
              ))}
            </datalist>
            <ol className="mt-10 flex max-w-5xl flex-col gap-4">
              {form.map((stage, index) => (
                <li key={index}>
                  {(index === 0 || form[index - 1].phase !== stage.phase) && stage.phase && (
                    <h3 className="mt-6 mb-3 font-heading text-lg font-semibold text-sun-300">{stage.phase}</h3>
                  )}
                  <StageFields
                    stage={stage}
                    index={index}
                    total={form.length}
                    onChange={(changes) =>
                      onChange((rows) => rows.map((row, i) => (i === index ? { ...row, ...changes } : row)))
                    }
                    onMove={(to) => {
                      onChange((rows) => moveItem(rows, index, to));
                      focusLater(rowId(to));
                    }}
                    onRemove={() => {
                      onChange((rows) => rows.filter((_, i) => i !== index));
                      focusLater(form.length > 1 ? rowId(Math.min(index, form.length - 2)) : ADD_ID);
                    }}
                  />
                </li>
              ))}
            </ol>
            <div className="mt-6">
              <Button
                type="button"
                id={ADD_ID}
                variant="outline"
                disabled={form.length >= MAX_STAGES}
                onClick={() => {
                  onChange((rows) => [...rows, emptyStage(rows.at(-1)?.phase ?? "")]);
                  focusLater(rowId(form.length));
                }}
              >
                Agregar una actividad
              </Button>
              {form.length >= MAX_STAGES && (
                <p className="mt-2 text-sm text-muted-foreground">Ya llegó al máximo de {MAX_STAGES}.</p>
              )}
            </div>
          </>
        );
      }}
    </VersionedForm>
  );
}

const ADD_ID = fieldId("etapa-agregar");
const PHASES_ID = "fases-del-cronograma";
const rowId = (index: number) => fieldId(`etapa-${index}`);

type ToolsProps = {
  form: StageForm[];
  today: string;
  onTemplate: (start: string) => void;
  onEvenWeights: () => void;
};

/** Cargar la plantilla de construcción de la empresa y repartir el peso. */
function Tools({ form, today, onTemplate, onEvenWeights }: ToolsProps) {
  const id = useId();
  const [start, setStart] = useState(today);
  const [asking, setAsking] = useState(false);
  const started = form.some((stage) => stage.progress !== "0" || stage.actualStart);

  return (
    <div className="max-w-5xl rounded-lg border border-border bg-card p-5 sm:p-7">
      <h3 className="font-medium">Plantilla de construcción</h3>
      <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
        Carga las 4 fases y las 27 actividades de la plantilla de la empresa, con su responsable, sus días y las fechas
        previstas desde el inicio que elija. El peso queda igual para todas. Después ajústelas a este proyecto y guarde.
      </p>
      <div className="mt-5 flex flex-wrap items-end gap-3">
        <Field className="w-48">
          <FieldLabel htmlFor={`${id}-inicio`}>Inicio del proyecto</FieldLabel>
          <Input id={`${id}-inicio`} type="date" value={start} onChange={(event) => setStart(event.target.value)} />
        </Field>
        {asking ? (
          <div role="group" aria-label="Usar la plantilla" className="flex flex-wrap items-center gap-3">
            <p className="text-sm">
              Reemplaza las {form.length} actividades del formulario.
              {started && " Algunas ya tienen avance: se pierde."} Nada cambia hasta que guarde.
            </p>
            <Button
              type="button"
              variant="destructive"
              disabled={!start}
              onClick={() => {
                onTemplate(start);
                setAsking(false);
              }}
            >
              Reemplazar
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAsking(false)}>
              Cancelar
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            disabled={!start}
            onClick={() => (form.length > 0 ? setAsking(true) : onTemplate(start))}
          >
            Usar la plantilla
          </Button>
        )}
        <Button type="button" variant="ghost" disabled={form.length === 0} onClick={onEvenWeights}>
          Repartir el peso por igual
        </Button>
      </div>
    </div>
  );
}

function Totals({ stages }: { stages: Stage[] }) {
  const weight = totalWeight(stages);
  const progress = overallProgress(stages);
  const known = !Number.isNaN(weight);
  return (
    <dl
      className="mt-6 grid max-w-5xl grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3"
      aria-live="polite"
    >
      <div className="bg-card px-5 py-4">
        <dt className="text-sm text-muted-foreground">Actividades</dt>
        <dd className="mt-1 font-mono text-xl">{stages.length}</dd>
      </div>
      <div className="bg-card px-5 py-4">
        <dt className="text-sm text-muted-foreground">Suma de los pesos</dt>
        <dd className="mt-1 font-mono text-xl">
          {known ? `${weight} %` : "Revise"}
          {known && weight < 100 && <span className="block text-sm text-sun-300">Falta {100 - weight} %</span>}
          {known && weight > 100 && <span className="block text-sm text-sun-300">Sobra {weight - 100} %</span>}
        </dd>
      </div>
      <div className="col-span-2 bg-card px-5 py-4 sm:col-span-1">
        <dt className="text-sm text-muted-foreground">Avance del proyecto</dt>
        <dd className="mt-1 font-mono text-xl">
          {progress === undefined || Number.isNaN(progress) ? (
            <span className="text-base">Cuando los pesos sumen 100 %</span>
          ) : (
            `${progress} %`
          )}
        </dd>
      </div>
    </dl>
  );
}

type StageFieldsProps = {
  stage: StageForm;
  index: number;
  total: number;
  onChange: (changes: Partial<StageForm>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
};

const percentError = (value: string) => {
  const number = toNumber(value);
  return number >= 0 && number <= 100 ? undefined : "De 0 a 100.";
};

function StageFields({ stage, index, total, onChange, onMove, onRemove }: StageFieldsProps) {
  const id = rowId(index);
  const days = stage.plannedStart && stage.plannedEnd ? String(daysBetween(stage.plannedStart, stage.plannedEnd)) : "";

  return (
    <fieldset id={id} tabIndex={-1} className="rounded-lg border border-border bg-card/60 p-4 outline-none focus-visible:border-ring sm:p-5">
      <legend className="px-2 text-sm font-medium text-muted-foreground">Actividad {index + 1}</legend>
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1.2fr)_auto] md:items-end">
        <TextInput
          id={`${id}-name`}
          label="Actividad"
          value={stage.name}
          maxLength={120}
          onChange={(name) => onChange({ name })}
        />
        <TextInput
          id={`${id}-phase`}
          label="Fase"
          value={stage.phase}
          maxLength={80}
          list={PHASES_ID}
          onChange={(phase) => onChange({ phase })}
        />
        <Field>
          <FieldLabel htmlFor={`${id}-responsible`}>Responsable</FieldLabel>
          <select
            id={`${id}-responsible`}
            value={stage.responsible}
            onChange={(event) => onChange({ responsible: event.target.value as StageForm["responsible"] })}
            className="h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
          >
            <option value="">Sin indicar</option>
            {responsibles.map((value) => (
              <option key={value} value={value}>
                {responsibleLabel[value]}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex justify-end">
          <RowButtons subject={`actividad ${index + 1}`} index={index} total={total} onMove={onMove} onRemove={onRemove} />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <TextInput
          id={`${id}-plannedStart`}
          label="Inicio previsto"
          type="date"
          value={stage.plannedStart}
          onChange={(plannedStart) =>
            onChange(
              // Al mover el inicio, el fin se corre para conservar los días.
              plannedStart && days ? { plannedStart, plannedEnd: addDays(plannedStart, Number(days) - 1) } : { plannedStart },
            )
          }
        />
        <TextInput
          id={`${id}-days`}
          label="Nº días"
          value={days}
          inputMode="numeric"
          maxLength={3}
          disabled={!stage.plannedStart}
          onChange={(next) => {
            const count = Number(next);
            if (Number.isInteger(count) && count >= 1 && count <= 999) {
              onChange({ plannedEnd: addDays(stage.plannedStart, count - 1) });
            } else if (next === "") {
              onChange({ plannedEnd: "" });
            }
          }}
        />
        <TextInput
          id={`${id}-plannedEnd`}
          label="Fin previsto"
          type="date"
          value={stage.plannedEnd}
          onChange={(plannedEnd) => onChange({ plannedEnd })}
        />
        <TextInput
          id={`${id}-progress`}
          label="Avance (%)"
          value={stage.progress}
          inputMode="numeric"
          maxLength={3}
          error={percentError(stage.progress)}
          onChange={(progress) => onChange({ progress })}
        />
        <TextInput
          id={`${id}-weight`}
          label="Peso (%)"
          value={stage.weight}
          inputMode="numeric"
          maxLength={3}
          error={percentError(stage.weight)}
          onChange={(weight) => onChange({ weight })}
        />
        <TextInput
          id={`${id}-actualStart`}
          label="Inicio real"
          type="date"
          value={stage.actualStart}
          onChange={(actualStart) => onChange({ actualStart })}
        />
        <TextInput
          id={`${id}-actualEnd`}
          label="Fin real"
          type="date"
          value={stage.actualEnd}
          onChange={(actualEnd) => onChange({ actualEnd })}
        />
      </div>
    </fieldset>
  );
}
