"use client";

import { saveStagesAction, showScheduleAction } from "@/app/admin/client-actions";
import { fieldId, focusLater, RowButtons, TextInput } from "@/components/cms/editor-fields";
import { Button } from "@/components/ui/button";
import { moveItem } from "@/lib/cms/project-form";
import { MAX_STAGES, overallProgress, stagesSchema, totalWeight, type Stage } from "@/lib/portal/schedule";

import { VersionedForm } from "./versioned-form";
import { VisibilityPanel } from "./visibility-panel";

/** Mientras se escribe, los números son texto. */
type StageForm = Omit<Stage, "weight" | "progress"> & { weight: string; progress: string };

const toForm = (stages: Stage[]): StageForm[] =>
  stages.map((stage) => ({ ...stage, weight: String(stage.weight), progress: String(stage.progress) }));

const toNumber = (value: string) => (/^\d{1,3}$/.test(value.trim()) ? Number(value) : Number.NaN);

const toStages = (form: StageForm[]): Stage[] =>
  form.map((stage) => ({ ...stage, weight: toNumber(stage.weight), progress: toNumber(stage.progress) }));

const emptyStage: StageForm = {
  id: "",
  name: "",
  weight: "0",
  progress: "0",
  plannedStart: "",
  plannedEnd: "",
  actualStart: "",
  actualEnd: "",
};

type ScheduleEditorProps = {
  project: {
    id: string;
    name: string;
    version: number;
    visible: boolean;
    scheduleVisible: boolean;
    stages: Stage[];
  };
};

/** Etapas, pesos, fechas y avance de un proyecto privado. */
export function ScheduleEditor({ project }: ScheduleEditorProps) {
  const { id, name, version, visible, scheduleVisible, stages } = project;
  const complete = totalWeight(stages) === 100;

  return (
    <VersionedForm
      title="Etapas"
      version={version}
      current={toForm(stages)}
      fromForm={(form) => {
        const result = stagesSchema.safeParse(toStages(form));
        return result.success
          ? { data: result.data }
          : { error: result.error.issues[0]?.message ?? "Revise las etapas." };
      }}
      save={async (current, data) => {
        const result = await saveStagesAction(id, current, data);
        // Las etapas nuevas vuelven con su identificador.
        return result.ok
          ? { ok: true, data: { version: result.data.version, form: toForm(result.data.stages) } }
          : result;
      }}
      before={(synced) => (
        <VisibilityPanel
          subject={`cronograma de ${name}`}
          visible={scheduleVisible}
          status={
            !scheduleVisible
              ? "El cronograma y el avance están ocultos para el cliente."
              : visible
                ? "El cliente ve el cronograma y el avance."
                : "El cronograma está listo, pero el proyecto sigue oculto."
          }
          showWarning="El cliente verá las etapas, sus fechas y el avance calculado. Las fechas deben salir de documentos reales."
          hideWarning="El cliente dejará de ver las etapas, sus fechas y el avance."
          issues={complete ? [] : [{ message: "Los pesos de las etapas deben sumar exactamente 100 %." }]}
          dirty={!synced}
          action={(next) => showScheduleAction(id, next)}
        />
      )}
    >
      {(form, onChange) => (
        <>
          <Totals stages={toStages(form)} />
          <ol className="mt-10 flex max-w-4xl flex-col gap-6">
            {form.map((stage, index) => (
              <li key={index}>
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
                    focusLater(ADD_ID);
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
                onChange((rows) => [...rows, emptyStage]);
                focusLater(rowId(form.length));
              }}
            >
              Agregar una etapa
            </Button>
            {form.length >= MAX_STAGES && (
              <p className="mt-2 text-sm text-muted-foreground">Ya llegó al máximo de {MAX_STAGES}.</p>
            )}
          </div>
        </>
      )}
    </VersionedForm>
  );
}

const ADD_ID = fieldId("etapa-agregar");
const rowId = (index: number) => fieldId(`etapa-${index}`);

function Totals({ stages }: { stages: Stage[] }) {
  const weight = totalWeight(stages);
  const progress = overallProgress(stages);
  const known = !Number.isNaN(weight);
  return (
    <div className="max-w-3xl">
      <p className="max-w-2xl text-muted-foreground">
        El avance total es la suma del peso de cada etapa por su avance. Cada proyecto tiene sus propios pesos: defínalos
        con la empresa, no los calcule al azar.
      </p>
      <dl className="mt-6 grid gap-x-8 gap-y-3 border-y border-border py-5 sm:grid-cols-[auto_1fr]" aria-live="polite">
        <dt className="text-muted-foreground">Suma de los pesos</dt>
        <dd className="font-mono">
          {known ? `${weight} %` : "Revise los números"}
          {known && weight < 100 && <span className="text-sun-300"> (falta {100 - weight} %)</span>}
          {known && weight > 100 && <span className="text-sun-300"> (sobra {weight - 100} %)</span>}
        </dd>
        <dt className="text-muted-foreground">Avance del proyecto</dt>
        <dd className="font-mono">
          {progress === undefined || Number.isNaN(progress)
            ? "Se calcula cuando los pesos sumen 100 %"
            : `${progress} %`}
        </dd>
      </dl>
    </div>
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

const dates = [
  ["plannedStart", "Inicio previsto"],
  ["plannedEnd", "Fin previsto"],
  ["actualStart", "Inicio real"],
  ["actualEnd", "Fin real"],
] as const;

function StageFields({ stage, index, total, onChange, onMove, onRemove }: StageFieldsProps) {
  const id = rowId(index);
  const percent = (key: "weight" | "progress", label: string) => {
    const value = toNumber(stage[key]);
    return (
      <TextInput
        id={`${id}-${key}`}
        label={label}
        value={stage[key]}
        inputMode="numeric"
        maxLength={3}
        error={value >= 0 && value <= 100 ? undefined : "Use un número entero de 0 a 100."}
        onChange={(next) => onChange({ [key]: next })}
      />
    );
  };

  return (
    <fieldset id={id} tabIndex={-1} className="rounded-md border border-border p-5 outline-none focus-visible:border-ring">
      <legend className="px-2 font-medium">Etapa {index + 1}</legend>
      <div className="mb-4 flex justify-end">
        <RowButtons
          subject={`etapa ${index + 1}`}
          index={index}
          total={total}
          onMove={onMove}
          onRemove={onRemove}
        />
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sm:col-span-2">
          <TextInput
            id={`${id}-name`}
            label="Nombre"
            value={stage.name}
            maxLength={120}
            onChange={(name) => onChange({ name })}
          />
        </div>
        {percent("weight", "Peso (%)")}
        {percent("progress", "Avance (%)")}
        {dates.map(([key, label]) => (
          <TextInput
            key={key}
            id={`${id}-${key}`}
            label={label}
            type="date"
            value={stage[key]}
            onChange={(next) => onChange({ [key]: next })}
          />
        ))}
      </div>
    </fieldset>
  );
}
