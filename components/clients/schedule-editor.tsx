"use client";

import { saveStagesAction } from "@/app/admin/client-actions";
import { fieldId, focusLater, RowButtons, TextInput } from "@/components/cms/editor-fields";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { PhaseSummary } from "@/components/portal/phase-summary";
import { moveItem } from "@/lib/cms/project-form";
import {
  addDays,
  daysBetween,
  evenWeights,
  MAX_STAGES,
  responsibleLabel,
  responsibles,
  stagesSchema,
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
};

/** Fases, actividades, responsables, fechas y avance de un proyecto privado. */
export function ScheduleEditor({ project }: ScheduleEditorProps) {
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
            <Totals
              stages={toStages(form)}
              onEvenWeights={() =>
                onChange((rows) => {
                  const weights = evenWeights(rows.length);
                  return rows.map((row, index) => ({ ...row, weight: String(weights[index]) }));
                })
              }
            />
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

/** Avance por fase con lo que está en el formulario, antes de guardar. */
function Totals({ stages, onEvenWeights }: { stages: Stage[]; onEvenWeights: () => void }) {
  return (
    <section aria-labelledby="avance-por-fase" className="mt-6 max-w-5xl">
      <h3 id="avance-por-fase" className="font-medium">
        Avance por fase
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Se actualiza mientras edita. El avance total es la suma del peso × el avance de cada actividad.
      </p>
      <PhaseSummary stages={stages} className="mt-4" />
      <Button type="button" variant="ghost" className="mt-3" disabled={stages.length === 0} onClick={onEvenWeights}>
        Repartir el peso por igual
      </Button>
    </section>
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
