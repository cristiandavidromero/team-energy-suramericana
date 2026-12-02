"use server";

import { formatDateRange } from "@/lib/course-format";
import { isOpen, todayInBogota, type Course } from "@/lib/courses";
import { sendFormEmail, withinFormLimit } from "@/lib/form-email";
import { getCourses } from "@/lib/server/site-collections";
import {
  enrollmentSchema,
  interestSchema,
  trainingFields,
  type TrainingField,
  type TrainingFormState,
} from "@/lib/training-schema";

/** Preinscripción a un curso (si el formulario trae `curso`) o solicitud de capacitación. */
export async function submitTraining(
  _prev: TrainingFormState,
  formData: FormData,
): Promise<TrainingFormState> {
  const submittedAt = Date.now();

  // Honeypot: un humano no ve ni llena este campo.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { status: "success", submittedAt };
  }

  const values = Object.fromEntries(
    trainingFields.map((field) => [field, String(formData.get(field) ?? "")]),
  ) as Record<TrainingField, string>;

  const fail = (
    message: string,
    fieldErrors?: TrainingFormState["fieldErrors"],
  ): TrainingFormState => ({ status: "error", message, fieldErrors, values, submittedAt });

  if (!(await withinFormLimit("cursos"))) {
    return fail(
      "Recibimos varias solicitudes seguidas desde su conexión. Espere unos minutos o escríbanos por WhatsApp.",
    );
  }

  // No se confía en la página: el curso debe existir y seguir abierto al enviar.
  let course: Course | undefined;
  if (formData.has("curso")) {
    const slug = String(formData.get("curso"));
    course = (await getCourses()).find((item) => item.slug === slug);
    if (!course || !isOpen(course, todayInBogota())) {
      return fail("Las inscripciones de este curso están cerradas.");
    }
  }

  const parsed = (course ? enrollmentSchema : interestSchema).safeParse(values);
  if (!parsed.success) {
    const fieldErrors: TrainingFormState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as TrainingField;
      fieldErrors[key] ??= issue.message;
    }
    return fail("Revise los campos marcados para enviar la solicitud.", fieldErrors);
  }

  const { data } = parsed;
  const topic = course ? course.nombre : values.tema.trim();

  try {
    await sendFormEmail({
      form: "cursos",
      subject: `${course ? "Preinscripción" : "Capacitación"}: ${topic} (${data.nombre})`,
      heading: course ? "Nueva preinscripción a un curso" : "Nueva solicitud de capacitación",
      replyTo: data.correo,
      rows: [
        [course ? "Curso" : "Tema", topic],
        ["Fechas", course && formatDateRange(course)],
        ["Código del curso", course?.slug],
        ["Personas", String(data.personas)],
        ["Nombre", data.nombre],
        ["Empresa", data.empresa],
        ["Ciudad", data.ciudad],
        ["Teléfono", data.telefono],
        ["Correo", data.correo],
        ["Mensaje", data.mensaje],
      ],
    });
    return { status: "success", submittedAt };
  } catch (error) {
    console.error("[cursos] No se pudo enviar la solicitud:", error);
    return fail(
      "No pudimos enviar su solicitud en este momento. Intente de nuevo o escríbanos por WhatsApp.",
    );
  }
}
