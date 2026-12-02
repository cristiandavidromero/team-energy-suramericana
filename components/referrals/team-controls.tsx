"use client";

import { useRouter } from "next/navigation";

import {
  addAdjustmentAction,
  advanceCommissionAction,
  createTermsAction,
  openCommissionAction,
  publishTermsAction,
  retireTermsAction,
  reviewApplicationAction,
  updateLeadAction,
} from "@/app/admin/referral-actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { leadModalities, type CommissionStatus, type LeadModality, type LeadStatus } from "@/lib/portal/kinds";
import { parsePesos } from "@/lib/portal/payments";
import { modalityHelp } from "@/lib/referrals/copy";
import { leadStatusLabel, modalityLabel } from "@/lib/referrals/rules";
import type { ActionResult } from "@/lib/server/action";

import { ActionForm, type FormField } from "@/components/forms/action-form";

/* ---------- Solicitudes ---------- */

export function ReviewApplication({ id, name }: { id: string; name: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <ConfirmButton
        variant="default"
        label="Aprobar e invitar"
        subject={name}
        warning={`${name} recibirá una invitación por correo para crear su cuenta de referidor. Si ya tiene cuenta, se le da el acceso.`}
        action={() => reviewApplicationAction(id, true)}
      />
      <ConfirmButton
        label="Rechazar"
        subject={name}
        warning="La solicitud quedará rechazada. No se le envía un aviso a la persona."
        action={() => reviewApplicationAction(id, false)}
      />
    </div>
  );
}

/* ---------- Prospectos ---------- */

type LeadControlsProps = { id: string; version: number; next: readonly LeadStatus[] };

export function LeadControls({ id, version, next }: LeadControlsProps) {
  if (next.length === 0) return <p className="text-muted-foreground">Este prospecto ya está cerrado.</p>;
  const fields: FormField[] = [
    { name: "status", label: "Nuevo estado", type: "select", options: next.map((status) => [status, leadStatusLabel[status]]) },
    { name: "note", label: "Nota interna", type: "textarea", optional: true, maxLength: 2000, help: "El referidor no la ve." },
  ];
  if (next.includes("aceptado")) {
    fields.push(
      {
        name: "modality",
        label: "Modalidad (solo al aceptarlo)",
        type: "radio",
        optional: true,
        options: leadModalities.map((modality) => [modality, `${modalityLabel[modality]}: ${modalityHelp[modality]}`]),
      },
      {
        name: "modalityReason",
        label: "Criterio con el que eligió la modalidad",
        type: "textarea",
        optional: true,
        maxLength: 1000,
        help: "Debe poder comprobarse. Al aceptarlo, la modalidad y la versión de las condiciones quedan fijas.",
      },
    );
  }
  return (
    // Sin clave: así el aviso de guardado se conserva después de actualizar la página.
    <ActionForm
      submit="Guardar el cambio"
      done="Cambio guardado. Le avisamos al referidor por correo."
      fields={fields}
      action={(values) =>
        updateLeadAction(id, version, {
          status: values.status as LeadStatus,
          note: values.note,
          modality: (values.modality ?? "") as LeadModality | "",
          modalityReason: values.modalityReason ?? "",
        })
      }
    />
  );
}

/* ---------- Condiciones ---------- */

const rateFromText = (text: string) => Math.round(Number(text.replace(",", ".")) * 100);

export function TermsForm() {
  return (
    <ActionForm
      columns
      submit="Crear el borrador"
      done="Borrador creado. Revíselo antes de publicarlo."
      fields={[
        { name: "title", label: "Título", maxLength: 120 },
        { name: "protectionDays", label: "Días de protección de una recomendación", type: "number" },
        { name: "commercialRate", label: "Porcentaje, referido comercial", help: "Por ejemplo: 2 o 2,5", maxLength: 6 },
        { name: "managedRate", label: "Porcentaje, negocio gestionado", help: "Por ejemplo: 4", maxLength: 6 },
        { name: "base", label: "Base de la comisión", type: "textarea", maxLength: 2000 },
        { name: "causation", label: "Cuándo se causa", type: "textarea", maxLength: 2000 },
        { name: "payment", label: "Pago, impuestos y retenciones", type: "textarea", maxLength: 2000 },
        { name: "participation", label: "Quién puede participar y exclusiones", type: "textarea", maxLength: 2000 },
        { name: "body", label: "Condiciones completas", type: "textarea", maxLength: 20000 },
        {
          name: "example",
          label: "Es un ejemplo ficticio: solo funciona en desarrollo, nunca en el sitio publicado.",
          type: "checkbox",
          optional: true,
        },
      ]}
      action={(values) =>
        createTermsAction({
          example: values.example === "si",
          title: values.title,
          commercialRate: rateFromText(values.commercialRate),
          managedRate: rateFromText(values.managedRate),
          base: values.base,
          causation: values.causation,
          payment: values.payment,
          participation: values.participation,
          protectionDays: Number(values.protectionDays),
          body: values.body,
        })
      }
    />
  );
}

export function TermsButtons({ id, number, status }: { id: string; number: number; status: string }) {
  if (status === "borrador") {
    return (
      <ConfirmButton
        variant="default"
        label="Publicar"
        subject={`versión ${number}`}
        warning="Será la versión vigente y retirará la anterior. Los referidores deberán aceptarla; los prospectos ya aceptados conservan su versión."
        action={() => publishTermsAction(id)}
      />
    );
  }
  if (status === "vigente") {
    return (
      <ConfirmButton
        label="Retirar"
        subject={`versión ${number}`}
        warning="El programa se cerrará: no se recibirán solicitudes ni recomendaciones hasta publicar otra versión."
        action={() => retireTermsAction(id)}
      />
    );
  }
  return null;
}

/* ---------- Comisiones ---------- */

export function OpenCommission({ leadId, name }: { leadId: string; name: string }) {
  const router = useRouter();
  return (
    <ConfirmButton
      variant="default"
      label="Abrir la comisión"
      subject={name}
      warning="Se crea la comisión pendiente con la modalidad y la versión que se fijaron al aceptar el prospecto."
      action={async () => {
        const result = await openCommissionAction(leadId);
        if (result.ok) router.push(`/admin/comisiones/${result.data.id}`);
        return result as ActionResult;
      }}
    />
  );
}

const note = (label: string, optional = false): FormField => ({ name: "note", label, type: "textarea", optional, maxLength: 2000 });

type StepsProps = { id: string; version: number; status: CommissionStatus; today: string };

/** El paso que corresponde al estado actual, y la opción de descartarla. */
export function CommissionSteps({ id, version, status, today }: StepsProps) {
  const send = (step: Parameters<typeof advanceCommissionAction>[2]) => advanceCommissionAction(id, version, step);
  const forms: Partial<Record<CommissionStatus, React.ReactNode>> = {
    pendiente: (
      <ActionForm key="causar" submit="Marcar como causada" done="Comisión causada." fields={[note("Qué condición se cumplió")]} action={(v) => send({ step: "causar", note: v.note })} />
    ),
    causada: (
      <ActionForm
        key="solicitar"
        submit="Solicitar la aprobación"
        done="Comisión enviada a aprobación."
        fields={[
          { name: "base", label: "Base aprobada, en pesos", help: "Sin centavos. Por ejemplo: 50.000.000", maxLength: 24 },
          note("De dónde sale la base"),
        ]}
        action={async (v) => {
          const base = parsePesos(v.base);
          if (base === undefined || base <= 0) return { ok: false, code: "datos_invalidos", message: "Escriba la base en pesos, sin centavos." };
          return send({ step: "solicitar", baseAmount: base, note: v.note });
        }}
      />
    ),
    en_aprobacion: (
      <ActionForm key="aprobar" submit="Aprobar" done="Comisión aprobada." fields={[note("Comentario", true)]} action={(v) => send({ step: "aprobar", note: v.note })} />
    ),
    aprobada: (
      <ActionForm
        key="programar"
        submit="Programar el pago"
        done="Pago programado."
        fields={[{ name: "date", label: "Fecha prevista del pago", type: "date", defaultValue: today }, note("Comentario", true)]}
        action={(v) => send({ step: "programar", date: v.date, note: v.note })}
      />
    ),
  };
  const payment = (
    <ActionForm
      key="pagar"
      submit="Registrar el pago"
      done="Pago registrado."
      fields={[
        { name: "date", label: "Fecha del pago", type: "date", defaultValue: today },
        { name: "reference", label: "Comprobante de egreso", maxLength: 80 },
        note("Comentario", true),
      ]}
      action={(v) => send({ step: "pagar", date: v.date, reference: v.reference, note: v.note })}
    />
  );
  const canDiscard = ["pendiente", "causada", "en_aprobacion", "aprobada", "programada"].includes(status);

  return (
    <div className="flex flex-col gap-10">
      {forms[status]}
      {(status === "aprobada" || status === "programada") && (
        <div>
          <h3 className="font-medium">Registrar el pago</h3>
          {payment}
        </div>
      )}
      {canDiscard && (
        <details>
          <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-sun-300">
            {["pendiente", "causada"].includes(status) ? "Marcar que no procede" : "Anular la comisión"}
          </summary>
          <ActionForm key="descartar" submit="Confirmar" done="Cambio guardado." fields={[note("Motivo")]} action={(v) => send({ step: "descartar", note: v.note })} />
        </details>
      )}
    </div>
  );
}

export function AdjustmentForm({ id }: { id: string }) {
  return (
    <ActionForm
      submit="Registrar el ajuste"
      done="Ajuste registrado."
      fields={[
        { name: "amount", label: "Valor en pesos", help: "Negativo para una devolución. Por ejemplo: -100.000", maxLength: 24 },
        { name: "reason", label: "Motivo", type: "textarea", maxLength: 1000 },
      ]}
      action={async (v) => {
        const amount = parsePesos(v.amount);
        if (amount === undefined || amount === 0) return { ok: false, code: "datos_invalidos", message: "Escriba el valor en pesos, sin centavos." };
        return addAdjustmentAction(id, amount, v.reason);
      }}
    />
  );
}
