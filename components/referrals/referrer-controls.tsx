"use client";

import { acceptTermsAction, registerLeadAction, withdrawLeadAction } from "@/app/(referidor)/referidos/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";

import { ActionForm } from "@/components/forms/action-form";

export function AcceptTerms({ termsId, number }: { termsId: string; number: number }) {
  return (
    <ConfirmButton
      variant="default"
      label={`Acepto la versión ${number}`}
      subject="condiciones del programa"
      warning="Confirme que leyó las condiciones completas. Su aceptación queda registrada con la fecha y la hora."
      action={() => acceptTermsAction(termsId)}
    />
  );
}

export function LeadForm() {
  return (
    <ActionForm
      columns
      submit="Registrar la recomendación"
      done="Registramos su recomendación. El equipo la revisará."
      fields={[
        { name: "name", label: "Empresa, finca o persona", maxLength: 120 },
        { name: "document", label: "NIT o número de documento", maxLength: 20, help: "Solo se usa para evitar recomendaciones repetidas." },
        { name: "contactName", label: "Persona de contacto", maxLength: 80 },
        { name: "phone", label: "Celular de contacto", type: "tel", maxLength: 20 },
        { name: "email", label: "Correo de contacto", type: "email", optional: true, maxLength: 120 },
        { name: "city", label: "Ciudad o municipio", maxLength: 80 },
        { name: "notes", label: "Qué necesita", type: "textarea", optional: true, maxLength: 1000 },
        { name: "authorized", label: "La persona me autorizó a compartir estos datos con Team Energy.", type: "checkbox" },
        { name: "notPublic", label: "No es una entidad pública.", type: "checkbox", help: "Por ahora el programa no acepta entidades públicas." },
      ]}
      action={(values) =>
        registerLeadAction({
          name: values.name,
          document: values.document,
          contactName: values.contactName,
          phone: values.phone,
          email: values.email,
          city: values.city,
          notes: values.notes,
          authorized: (values.authorized === "si") as true,
          notPublic: (values.notPublic === "si") as true,
        })
      }
    />
  );
}

export function WithdrawLead({ id, name }: { id: string; name: string }) {
  return (
    <ConfirmButton
      label="Retirar"
      subject={name}
      warning="La recomendación quedará retirada y no se podrá reactivar."
      action={() => withdrawLeadAction(id)}
    />
  );
}
