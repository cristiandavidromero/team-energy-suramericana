import { z } from "zod";

import { contactSchema } from "./contact-schema";

// Formulario de cursos: preinscripción a un curso o solicitud de una capacitación.

/** Preinscripción: el curso se valida en el servidor contra los cursos publicados. */
export const enrollmentSchema = contactSchema
  .pick({ nombre: true, empresa: true, telefono: true, correo: true, mensaje: true, autorizacion: true })
  .extend({
    ciudad: z
      .string()
      .trim()
      .min(2, "Escriba su ciudad o municipio.")
      .max(60, "Use máximo 60 caracteres."),
    personas: z.coerce
      .number({ error: "Escriba un número." })
      .int("Escriba un número entero.")
      .min(1, "Escriba al menos 1 persona.")
      .max(500, "Escriba máximo 500 personas."),
  });

/** Solicitud de capacitación: la persona escribe el tema. */
export const interestSchema = enrollmentSchema.extend({
  tema: z
    .string()
    .trim()
    .min(3, "Escriba el tema que le interesa.")
    .max(120, "Use máximo 120 caracteres."),
});

export type TrainingField = keyof z.infer<typeof interestSchema>;

export const trainingFields = interestSchema.keyof().options;

export type TrainingFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<TrainingField, string>>;
  /** Valores enviados, para no perderlos si hay errores. */
  values?: Partial<Record<TrainingField, string>>;
  /** Cambia en cada envío para volver a montar el formulario con los valores. */
  submittedAt?: number;
};
