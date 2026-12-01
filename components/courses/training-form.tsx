"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { CircleCheckIcon } from "lucide-react";

import { submitTraining } from "@/app/(site)/academia/cursos/actions";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { whatsappUrl, type Company } from "@/lib/company";
import type { TrainingField, TrainingFormState } from "@/lib/training-schema";

const initialState: TrainingFormState = { status: "idle" };

type TrainingFormProps = {
  company: Pick<Company, "telefono" | "mensaje_whatsapp">;
  /** Con curso es una preinscripción; sin curso, una solicitud de capacitación. */
  course?: { slug: string; name: string };
};

export function TrainingForm({ company, course }: TrainingFormProps) {
  const [state, action, pending] = useActionState(submitTraining, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  // Las páginas visitadas quedan montadas: los id deben ser únicos entre formularios.
  const uid = useId();

  // Tras un envío: foco en el primer campo con error o en el mensaje de éxito.
  useEffect(() => {
    if (state.status === "error" && state.fieldErrors) {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
    }
    if (state.status === "success") successRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="flex min-h-72 flex-col justify-center rounded-md border border-border bg-background p-8 outline-none sm:p-10"
      >
        <CircleCheckIcon aria-hidden className="size-9 text-[#3ccf7a]" />
        <h3 className="mt-5 text-title">Recibimos su solicitud</h3>
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
          {course
            ? "Su cupo todavía no está confirmado. Nuestro equipo le contactará para informarle la disponibilidad y los siguientes pasos."
            : "Nuestro equipo revisará su solicitud y le contactará."}
        </p>
      </div>
    );
  }

  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const whatsapp = whatsappUrl(
    company,
    course
      ? `Hola, TEAM ENERGY. Quiero información sobre el curso: ${course.name}.`
      : "Hola, TEAM ENERGY. Quiero información sobre cursos y capacitaciones.",
  );

  /** Atributos comunes de cada campo: id, nombre, valor y error. */
  const bind = (name: TrainingField) => ({
    id: `${uid}-${name}`,
    name,
    defaultValue: v[name],
    "aria-invalid": Boolean(err[name]),
    "aria-describedby": err[name] ? `${uid}-${name}-error` : undefined,
  });

  const field = (name: TrainingField, label: string, control: React.ReactNode) => (
    <Field data-invalid={Boolean(err[name]) || undefined}>
      <FieldLabel htmlFor={`${uid}-${name}`}>{label}</FieldLabel>
      {control}
      <FieldError id={`${uid}-${name}-error`}>{err[name]}</FieldError>
    </Field>
  );

  return (
    <form
      key={state.submittedAt ?? "inicial"}
      ref={formRef}
      action={action}
      noValidate
      className="relative rounded-md border border-border bg-background p-6 sm:p-10"
    >
      {course && <input type="hidden" name="curso" value={course.slug} />}
      <p className="text-muted-foreground">Los campos marcados con * son obligatorios.</p>

      {state.status === "error" && state.message && (
        <Alert variant="destructive" className="mt-6" aria-live="polite">
          <AlertTitle>No se envió la solicitud</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}

      <FieldGroup className="mt-8">
        {!course &&
          field(
            "tema",
            "Tema que le interesa *",
            <Input
              {...bind("tema")}
              autoComplete="off"
              placeholder="Ej.: mantenimiento solar"
              required
            />,
          )}

        <div className="grid gap-5 sm:grid-cols-2">
          {field("nombre", "Nombre completo *", <Input {...bind("nombre")} autoComplete="name" required />)}
          {field("empresa", "Empresa", <Input {...bind("empresa")} autoComplete="organization" />)}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {field(
            "ciudad",
            "Ciudad o municipio *",
            <Input {...bind("ciudad")} autoComplete="address-level2" required />,
          )}
          {field(
            "personas",
            "Número de personas *",
            <Input
              {...bind("personas")}
              defaultValue={v.personas ?? "1"}
              type="number"
              inputMode="numeric"
              autoComplete="off"
              min={1}
              max={500}
              required
            />,
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {field(
            "telefono",
            "Teléfono o WhatsApp *",
            <Input {...bind("telefono")} type="tel" inputMode="tel" autoComplete="tel" required />,
          )}
          {field(
            "correo",
            "Correo electrónico *",
            <Input
              {...bind("correo")}
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              required
            />,
          )}
        </div>

        {field("mensaje", "Preguntas o comentarios", <Textarea {...bind("mensaje")} rows={3} />)}

        {/* Honeypot anti-spam: oculto para personas y lectores de pantalla */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor={`${uid}-website`}>No llenar este campo</label>
          <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <Field orientation="horizontal" data-invalid={Boolean(err.autorizacion) || undefined}>
          <Checkbox
            id={`${uid}-autorizacion`}
            name="autorizacion"
            defaultChecked={v.autorizacion === "on"}
            aria-invalid={Boolean(err.autorizacion)}
            aria-describedby={err.autorizacion ? `${uid}-autorizacion-error` : undefined}
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor={`${uid}-autorizacion`} className="font-normal">
              Autorizo a TEAM ENERGY SURAMÉRICA S.A.S. a tratar mis datos personales para gestionar
              esta solicitud, conforme a la Ley 1581 de 2012. *
            </FieldLabel>
            <FieldError id={`${uid}-autorizacion-error`}>{err.autorizacion}</FieldError>
          </div>
        </Field>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Button type="submit" size="lg" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" aria-hidden />}
            {pending ? "Enviando solicitud…" : course ? "Enviar preinscripción" : "Enviar solicitud"}
          </Button>
          <a
            href={whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "ghost", size: "lg" })}
          >
            <WhatsAppIcon data-icon="inline-start" />
            Prefiero WhatsApp
          </a>
        </div>
        <p aria-live="polite" className="sr-only">
          {pending ? "Enviando solicitud" : ""}
        </p>
      </FieldGroup>
    </form>
  );
}
