"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CircleCheckIcon } from "lucide-react";

import { submitContact } from "@/app/(site)/contacto/actions";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { BILL_FIELD } from "@/lib/bill-files";
import {
  contactSchema,
  sectors,
  type ContactField,
  type ContactFormState,
} from "@/lib/contact-schema";

import { BillUpload } from "./bill-upload";

const initialState: ContactFormState = { status: "idle" };

/** Mensaje automático del catálogo, sin cambios. */
const QUOTE_PATTERN = /^Quiero cotizar este producto: .{1,80}\.$/;

/** `whatsapp`: enlace con el mensaje inicial de la empresa. */
export function ContactForm({ whatsapp }: { whatsapp: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [state, action, pending] = useActionState(
    async (prev: ContactFormState, formData: FormData): Promise<ContactFormState> => {
      for (const file of files) formData.append(BILL_FIELD, file);
      try {
        return await submitContact(prev, formData);
      } catch {
        // Sin conexión o solicitud rechazada: se conserva lo escrito y lo adjunto.
        return {
          status: "error",
          message:
            "No pudimos enviar su solicitud. Revise su conexión e intente de nuevo. Si adjuntó archivos, también puede enviarla sin ellos o escribirnos por WhatsApp.",
          values: Object.fromEntries(
            contactSchema.keyof().options.map((name) => [name, String(formData.get(name) ?? "")]),
          ),
          submittedAt: Date.now(),
        };
      }
    },
    initialState,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  // Tras un envío: foco en el primer campo con error o en el mensaje de éxito.
  useEffect(() => {
    if (state.status === "error" && state.fieldErrors) {
      const first = formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']");
      first?.focus();
    }
    if (state.status === "success") successRef.current?.focus();
  }, [state]);

  // Prellenado desde la calculadora (?consumo=...) y el catálogo (?producto=...).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    const consumo = params.get("consumo");
    const input = formRef.current?.querySelector<HTMLInputElement>("#consumo");
    if (consumo && input && !input.value) input.value = consumo.slice(0, 80);

    // No toca lo que escribió la persona; sí cambia el texto automático de otro producto.
    const producto = params.get("producto");
    const message = formRef.current?.querySelector<HTMLTextAreaElement>("#mensaje");
    if (producto && message && (!message.value || QUOTE_PATTERN.test(message.value))) {
      message.value = `Quiero cotizar este producto: ${producto.slice(0, 80)}.`;
    }
  }, []);

  if (state.status === "success") {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="flex min-h-80 flex-col justify-center rounded-md border border-border bg-paper p-8 outline-none sm:p-10"
      >
        <CircleCheckIcon aria-hidden className="size-9 text-[#1f9d55]" />
        <h2 className="mt-5 text-title">Recibimos su solicitud</h2>
        <p className="mt-3 max-w-md leading-relaxed text-muted-foreground">
          Un ingeniero de nuestro equipo revisará la información y le contactará para coordinar la
          evaluación energética.
        </p>
        <div className="mt-8">
          <a href="/contacto" className={buttonVariants({ variant: "outline" })}>
            Enviar otra solicitud
          </a>
        </div>
      </div>
    );
  }

  const v = state.values ?? {};
  const err = state.fieldErrors ?? {};
  const invalid = (f: ContactField) => Boolean(err[f]);

  return (
    <form
      key={state.submittedAt ?? "inicial"}
      ref={formRef}
      action={action}
      noValidate
      className="rounded-md border border-border bg-background p-6 sm:p-10"
      aria-describedby="form-intro"
    >
      <h2 className="text-title">Cuéntenos sobre su proyecto</h2>
      <p id="form-intro" className="mt-2 text-muted-foreground">
        Los campos marcados con * son obligatorios. Respondemos en horario hábil.
      </p>

      {state.status === "error" && state.message && (
        <Alert variant="destructive" className="mt-6" aria-live="polite">
          <AlertTitle>No se envió la solicitud</AlertTitle>
          <AlertDescription>
            {state.message}{" "}
            {!state.fieldErrors && (
              <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                Escribir por WhatsApp
              </a>
            )}
          </AlertDescription>
        </Alert>
      )}

      <FieldGroup className="mt-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={invalid("nombre") || undefined}>
            <FieldLabel htmlFor="nombre">Nombre completo *</FieldLabel>
            <Input
              id="nombre"
              name="nombre"
              autoComplete="name"
              defaultValue={v.nombre}
              aria-invalid={invalid("nombre")}
              aria-describedby={invalid("nombre") ? "nombre-error" : undefined}
              required
            />
            <FieldError id="nombre-error">{err.nombre}</FieldError>
          </Field>

          <Field data-invalid={invalid("empresa") || undefined}>
            <FieldLabel htmlFor="empresa">Empresa o finca</FieldLabel>
            <Input
              id="empresa"
              name="empresa"
              autoComplete="organization"
              defaultValue={v.empresa}
              aria-invalid={invalid("empresa")}
              aria-describedby={invalid("empresa") ? "empresa-error" : undefined}
            />
            <FieldError id="empresa-error">{err.empresa}</FieldError>
          </Field>
        </div>

        <FieldSet data-invalid={invalid("sector") || undefined}>
          <FieldLegend variant="label">Tipo de proyecto *</FieldLegend>
          <RadioGroup
            name="sector"
            defaultValue={v.sector || undefined}
            aria-invalid={invalid("sector")}
            aria-describedby={invalid("sector") ? "sector-error" : undefined}
            className="flex flex-wrap gap-2"
          >
            {sectors.map((s) => (
              <FieldLabel key={s.value} htmlFor={`sector-${s.value}`} className="w-auto!">
                <Field orientation="horizontal" className="px-3.5! py-2.5!">
                  <RadioGroupItem
                    value={s.value}
                    id={`sector-${s.value}`}
                    aria-label={s.label}
                    aria-invalid={invalid("sector")}
                  />
                  <span className="text-sm font-medium">{s.label}</span>
                </Field>
              </FieldLabel>
            ))}
          </RadioGroup>
          <FieldError id="sector-error">{err.sector}</FieldError>
        </FieldSet>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={invalid("ciudad") || undefined}>
            <FieldLabel htmlFor="ciudad">Ciudad o municipio del proyecto *</FieldLabel>
            <Input
              id="ciudad"
              name="ciudad"
              autoComplete="address-level2"
              placeholder="Ej.: Yopal"
              defaultValue={v.ciudad}
              aria-invalid={invalid("ciudad")}
              aria-describedby={invalid("ciudad") ? "ciudad-error" : undefined}
              required
            />
            <FieldError id="ciudad-error">{err.ciudad}</FieldError>
          </Field>

          <Field data-invalid={invalid("consumo") || undefined}>
            <FieldLabel htmlFor="consumo">Consumo o factura mensual</FieldLabel>
            <Input
              id="consumo"
              name="consumo"
              autoComplete="off"
              placeholder="Ej.: 1.200 kWh o $850.000"
              defaultValue={v.consumo}
              aria-invalid={invalid("consumo")}
              aria-describedby={invalid("consumo") ? "consumo-help consumo-error" : "consumo-help"}
            />
            <FieldDescription id="consumo-help">
              Un valor aproximado es suficiente. Si adjunta su factura, puede dejarlo vacío.
            </FieldDescription>
            <FieldError id="consumo-error">{err.consumo}</FieldError>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={invalid("telefono") || undefined}>
            <FieldLabel htmlFor="telefono">Teléfono o WhatsApp *</FieldLabel>
            <Input
              id="telefono"
              name="telefono"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              defaultValue={v.telefono}
              aria-invalid={invalid("telefono")}
              aria-describedby={invalid("telefono") ? "telefono-error" : undefined}
              required
            />
            <FieldError id="telefono-error">{err.telefono}</FieldError>
          </Field>

          <Field data-invalid={invalid("correo") || undefined}>
            <FieldLabel htmlFor="correo">Correo electrónico *</FieldLabel>
            <Input
              id="correo"
              name="correo"
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              defaultValue={v.correo}
              aria-invalid={invalid("correo")}
              aria-describedby={invalid("correo") ? "correo-error" : undefined}
              required
            />
            <FieldError id="correo-error">{err.correo}</FieldError>
          </Field>
        </div>

        <Field data-invalid={invalid("mensaje") || undefined}>
          <FieldLabel htmlFor="mensaje">¿Qué necesita?</FieldLabel>
          <Textarea
            id="mensaje"
            name="mensaje"
            rows={4}
            placeholder="Ej.: queremos reducir la factura de la planta y tenemos 400 m² de cubierta disponible."
            defaultValue={v.mensaje}
            aria-invalid={invalid("mensaje")}
            aria-describedby={invalid("mensaje") ? "mensaje-error" : undefined}
          />
          <FieldError id="mensaje-error">{err.mensaje}</FieldError>
        </Field>

        <BillUpload
          files={files}
          onFilesChange={setFiles}
          preparing={preparing}
          onPreparingChange={setPreparing}
          serverError={err.factura}
          disabled={pending}
        />

        {/* Honeypot anti-spam: oculto para personas y lectores de pantalla */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label htmlFor="website">No llenar este campo</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <Field orientation="horizontal" data-invalid={invalid("autorizacion") || undefined}>
          <Checkbox
            id="autorizacion"
            name="autorizacion"
            defaultChecked={v.autorizacion === "on"}
            aria-invalid={invalid("autorizacion")}
            aria-describedby={invalid("autorizacion") ? "autorizacion-error" : undefined}
          />
          <div className="flex flex-col gap-1">
            <FieldLabel htmlFor="autorizacion" className="font-normal">
              Autorizo a TEAM ENERGY SURAMÉRICA S.A.S. a tratar mis datos personales, incluidos los de
              la factura si la adjunto, para responder esta solicitud, conforme a la Ley 1581 de 2012. *
            </FieldLabel>
            <FieldError id="autorizacion-error">{err.autorizacion}</FieldError>
          </div>
        </Field>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
          <Button type="submit" size="lg" disabled={pending || preparing}>
            {pending && <Spinner data-icon="inline-start" aria-hidden />}
            {pending ? "Enviando solicitud…" : "Enviar solicitud"}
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
