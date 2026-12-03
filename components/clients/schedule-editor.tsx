"use client";

import { useId, useState } from "react";

import { saveStagesAction } from "@/app/admin/client-actions";
import { fieldId, focusLater, RowButtons, TextInput } from "@/components/cms/editor-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { PhaseSummary } from "@/components/portal/phase-summary";
import { ScheduleChart, ScheduleSummary } from "@/components/portal/schedule-chart";
import { moveItem } from "@/lib/cms/project-form";
import { templatePhases, withAutoWeights } from "@/lib/portal/construction-template";
import {
  addDays,
  daysBetween,
  MAX_STAGES,
  responsibleLabel,
  responsibles,
  stagesSchema,
  type Stage,
} from "@/lib/portal/schedule";

import { VersionedForm } from "./versioned-form";

/** Mientras se escribe, el avance es texto. El peso no se escribe: se calcula por fase. */
type StageForm = Omit<Stage, "weight" | "progress"> & { weight: string; progress: string };

const selectClass =
  "h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30";

const toForm = (stages: Stage[]): StageForm[] =>
  stages.map((stage) => ({ ...stage, weight: String(stage.weight), progress: String(stage.progress) }));

const toNumber = (value: string) => (/^\d{1,3}$/.test(value.trim()) ? Number(value) : Number.NaN);

/** Con el peso automático: cada fase conserva su peso y lo reparte entre sus actividades. */
const toStages = (form: StageForm[]): Stage[] =>
  withAutoWeights(form.map((stage) => ({ ...stage, weight: 0, progress: toNumber(stage.progress) })));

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
  /** Hoy en Colombia, para saber qué está atrasado. */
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
      before={(synced, form) => <Overview stages={toStages(form)} today={today} synced={synced} />}
      save={async (current, data) => {
        const result = await saveStagesAction(id, current, data);
        // Las actividades nuevas vuelven con su identificador.
        return result.ok
          ? { ok: true, data: { version: result.data.version, form: toForm(result.data.stages) } }
          : result;
      }}
    >
      {(form, onChange) => {
        const computed = toStages(form);
        const phases = [...new Set([...templatePhases, ...form.map((stage) => stage.phase).filter(Boolean)])];
        return (
          <>
            <ol className="mt-6 flex max-w-5xl flex-col gap-4">
              {form.map((stage, index) => (
                <li key={index}>
                  {(index === 0 || form[index - 1].phase !== stage.phase) && stage.phase && (
                    <h3 className="mt-6 mb-3 font-heading text-lg font-semibold text-sun-300">{stage.phase}</h3>
                  )}
                  <StageFields
                    stage={stage}
                    weight={computed[index]?.weight ?? 0}
                    phases={phases}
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
            <AddActivity
              phases={phases}
              full={form.length >= MAX_STAGES}
              onAdd={(phase) => {
                // Va al final de su fase; si la fase no tiene actividades, en el lugar de la fase.
                const last = form.findLastIndex((row) => row.phase === phase);
                const order = phases.indexOf(phase);
                const at =
                  last >= 0
                    ? last + 1
                    : (() => {
                        const next = form.findIndex((row) => phases.indexOf(row.phase) > order);
                        return next >= 0 ? next : form.length;
                      })();
                onChange((rows) => [...rows.slice(0, at), emptyStage(phase), ...rows.slice(at)]);
                focusLater(rowId(at));
              }}
            />
          </>
        );
      }}
    </VersionedForm>
  );
}

const ADD_ID = fieldId("etapa-agregar");
const rowId = (index: number) => fieldId(`etapa-${index}`);

/** «Cómo va»: se calcula con lo que está en pantalla, así que cambia al editar. */
function Overview({ stages, today, synced }: { stages: Stage[]; today: string; synced: boolean }) {
  if (stages.length === 0) return null;
  return (
    <section aria-labelledby="como-va" className="mt-12">
      <h2 id="como-va" className="text-title">
        Cómo va
      </h2>
      <p className="mt-2 text-muted-foreground" aria-live="polite">
        {synced
          ? "Está guardado: el cliente ve esto mismo."
          : "Se actualiza mientras edita. Guarde los cambios para que el cliente los vea."}
      </p>
      <div className="mt-6 flex flex-col gap-6">
        <ScheduleSummary stages={stages} today={today} />
        <PhaseSummary stages={stages} />
        <ScheduleChart stages={stages} today={today} />
      </div>
    </section>
  );
}

/** Agregar una actividad: primero se elige la fase. */
function AddActivity({ phases, full, onAdd }: { phases: string[]; full: boolean; onAdd: (phase: string) => void }) {
  const id = useId();
  const [phase, setPhase] = useState(phases[0] ?? "");
  return (
    <div className="mt-8 max-w-5xl rounded-lg border border-border bg-card p-5 sm:p-6">
      <h3 className="font-medium">Agregar una actividad</h3>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field className="w-full sm:w-80">
          <FieldLabel htmlFor={`${id}-fase`}>Fase</FieldLabel>
          <select id={`${id}-fase`} value={phase} onChange={(event) => setPhase(event.target.value)} className={selectClass}>
            {phases.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        <Button type="button" id={ADD_ID} variant="outline" disabled={full || !phase} onClick={() => onAdd(phase)}>
          Agregar a esta fase
        </Button>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {full
          ? `Ya llegó al máximo de ${MAX_STAGES} actividades.`
          : "Queda al final de esa fase y el peso de la fase se reparte de nuevo entre sus actividades."}
      </p>
    </div>
  );
}

type StageFieldsProps = {
  stage: StageForm;
  /** Peso automático de la actividad. */
  weight: number;
  phases: string[];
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

function StageFields({ stage, weight, phases, index, total, onChange, onMove, onRemove }: StageFieldsProps) {
  const id = rowId(index);
  const days = stage.plannedStart && stage.plannedEnd ? String(daysBetween(stage.plannedStart, stage.plannedEnd)) : "";

  return (
    <fieldset id={id} tabIndex={-1} className="rounded-lg border border-border bg-card/60 p-4 outline-none focus-visible:border-ring sm:p-5">
      <legend className="px-2 text-sm font-medium text-muted-foreground">
        Actividad {index + 1}
        <span className="font-normal"> (peso {weight} %)</span>
      </legend>
      <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_minmax(0,1.2fr)_auto] md:items-end">
        <TextInput
          id={`${id}-name`}
          label="Actividad"
          value={stage.name}
          maxLength={120}
          onChange={(name) => onChange({ name })}
        />
        <Field>
          <FieldLabel htmlFor={`${id}-phase`}>Fase</FieldLabel>
          <select
            id={`${id}-phase`}
            value={stage.phase}
            onChange={(event) => onChange({ phase: event.target.value })}
            className={selectClass}
          >
            {!stage.phase && <option value="">Sin fase</option>}
            {phases.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-responsible`}>Responsable</FieldLabel>
          <select
            id={`${id}-responsible`}
            value={stage.responsible}
            onChange={(event) => onChange({ responsible: event.target.value as StageForm["responsible"] })}
            className={selectClass}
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
