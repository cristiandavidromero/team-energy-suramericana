import type { LeadModality } from "@/lib/portal/kinds";

// Textos fijos del programa, tomados del plan aprobado (sección 9). Los
// porcentajes y las condiciones salen siempre de la versión vigente.

export const programCopy = {
  title: "Gane con Team Energy",
  lead: "Recomiende energía. Genere ingresos.",
  steps: [
    "Solicite participar. El equipo revisa su solicitud y le envía una invitación.",
    "Acepte las condiciones vigentes y reciba su código.",
    "Registre a la empresa o la persona que recomienda, con su autorización.",
    "Siga el avance. Cuando se cumplen las condiciones, Team Energy aprueba y paga la comisión.",
  ],
};

export const modalityHelp: Record<LeadModality, string> = {
  comercial: "Team Energy hace la gestión comercial y el cierre.",
  gestionado: "El referido llega con el negocio listo para formalizar.",
};
