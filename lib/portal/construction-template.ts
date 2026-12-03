import { addDays, evenWeights, type Responsible, type Stage } from "./schedule";

// Plantilla de cronograma de construcción de la empresa
// («6. Plantilla_Cronograma_Actividades_Construccion.xlsx»): fases, actividades,
// responsables y días. Cada actividad empieza a tantos días del inicio del
// proyecto como en la plantilla (algunas se cruzan, como allí).

type TemplateActivity = {
  phase: string;
  name: string;
  responsible: Responsible;
  /** Días desde el inicio del proyecto. */
  offset: number;
  /** Nº días. 0: la plantilla no le da días (por ejemplo, baterías en un sistema sin ellas). */
  days: number;
};

const F1 = "Fase 1: actividades iniciales";
const F2 = "Fase 2: cotización y compras";
const F3 = "Fase 3: comienzo de obra";
const F4 = "Fase 4: puesta en marcha y pruebas";

export const constructionTemplate: TemplateActivity[] = [
  { phase: F1, name: "Firma de contrato", responsible: "team_energy_cliente", offset: 0, days: 1 },
  { phase: F1, name: "Primer anticipo", responsible: "cliente", offset: 0, days: 1 },
  { phase: F1, name: "Ingeniería de detalle", responsible: "team_energy", offset: 1, days: 7 },
  { phase: F1, name: "Inicio de trámites con el operador de red", responsible: "team_energy", offset: 5, days: 1 },
  { phase: F1, name: "Listado final de materiales", responsible: "team_energy", offset: 5, days: 1 },
  { phase: F2, name: "Cotización y compra de materiales principales", responsible: "team_energy", offset: 5, days: 5 },
  { phase: F2, name: "Transporte de materiales hasta la obra", responsible: "team_energy", offset: 10, days: 3 },
  { phase: F3, name: "Trazado según la ingeniería aprobada", responsible: "team_energy", offset: 11, days: 1 },
  { phase: F3, name: "Obra: anclajes", responsible: "team_energy", offset: 12, days: 2 },
  { phase: F3, name: "Obra: estructura", responsible: "team_energy", offset: 14, days: 2 },
  { phase: F3, name: "Instalación de paneles", responsible: "team_energy", offset: 16, days: 2 },
  { phase: F3, name: "Canalizaciones DC", responsible: "team_energy", offset: 18, days: 2 },
  { phase: F3, name: "Obra civil: cuarto de inversores", responsible: "team_energy", offset: 18, days: 1 },
  { phase: F3, name: "Preparación para los inversores", responsible: "team_energy", offset: 18, days: 1 },
  { phase: F3, name: "Instalación de inversores", responsible: "team_energy", offset: 19, days: 1 },
  { phase: F3, name: "Instalación del banco de baterías", responsible: "team_energy", offset: 20, days: 0 },
  { phase: F3, name: "Instalación de tableros", responsible: "team_energy", offset: 21, days: 2 },
  { phase: F3, name: "Canalización AC", responsible: "team_energy", offset: 22, days: 2 },
  { phase: F3, name: "Cableado AC y DC", responsible: "team_energy", offset: 24, days: 1 },
  { phase: F4, name: "Energización", responsible: "team_energy", offset: 25, days: 2 },
  { phase: F4, name: "Pruebas", responsible: "team_energy", offset: 26, days: 1 },
  { phase: F4, name: "Segundo anticipo", responsible: "cliente", offset: 26, days: 1 },
  { phase: F4, name: "Visita RETIE", responsible: "team_energy", offset: 26, days: 1 },
  { phase: F4, name: "Aprobación del operador de red para la conexión", responsible: "team_energy", offset: 26, days: 8 },
  { phase: F4, name: "Inyección de excedentes", responsible: "team_energy", offset: 33, days: 1 },
  { phase: F4, name: "Firma del contrato con el operador de red", responsible: "team_energy_cliente", offset: 33, days: 8 },
  { phase: F4, name: "Pago total", responsible: "cliente", offset: 40, days: 2 },
];

/**
 * Actividades de un proyecto nuevo: las de la plantilla, sin fechas (las pone
 * el gestor, para no mostrarle al cliente fechas que nadie definió).
 */
export function templateWithoutDates(): Stage[] {
  return stagesFromTemplate("2000-01-01").map((stage) => ({ ...stage, plannedStart: "", plannedEnd: "" }));
}

/**
 * Actividades de la plantilla con fechas previstas desde `start` (AAAA-MM-DD) y
 * peso igual para todas. Una actividad sin días queda sin fechas.
 */
export function stagesFromTemplate(start: string): Stage[] {
  const weights = evenWeights(constructionTemplate.length);
  return constructionTemplate.map((activity, index) => ({
    id: "",
    phase: activity.phase,
    name: activity.name,
    responsible: activity.responsible,
    weight: weights[index],
    progress: 0,
    plannedStart: activity.days > 0 ? addDays(start, activity.offset) : "",
    plannedEnd: activity.days > 0 ? addDays(start, activity.offset + activity.days - 1) : "",
    actualStart: "",
    actualEnd: "",
  }));
}
