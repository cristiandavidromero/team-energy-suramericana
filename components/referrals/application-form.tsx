"use client";

import { submitApplicationAction } from "@/app/(site)/referidos/actions";

import { ActionForm } from "@/components/forms/action-form";

export function ApplicationForm() {
  return (
    <ActionForm
      columns
      submit="Enviar mi solicitud"
      done="Recibimos su solicitud. Si la aprobamos, le llegará una invitación por correo."
      fields={[
        { name: "name", label: "Nombre completo", maxLength: 80 },
        { name: "email", label: "Correo electrónico", type: "email", maxLength: 120 },
        { name: "phone", label: "Celular", type: "tel", maxLength: 20 },
        { name: "city", label: "Ciudad o municipio", maxLength: 80 },
        { name: "message", label: "Cuéntenos a quién podría recomendar", type: "textarea", optional: true, maxLength: 1000 },
        {
          name: "consent",
          label:
            "Autorizo a Team Energy a tratar estos datos para revisar mi solicitud y contactarme, según la Ley 1581 de 2012.",
          type: "checkbox",
        },
      ]}
      action={(values) =>
        submitApplicationAction({
          name: values.name,
          email: values.email,
          phone: values.phone,
          city: values.city,
          message: values.message,
          consent: values.consent === "si",
          website: "",
        })
      }
    />
  );
}
