// Líneas de servicio. Fuente: brochure 2026 y sitio anterior (docs/brief.md §4).
// Los "incluye" salen del alcance real de los proyectos del portafolio.

import type { ProjectKind } from "@/lib/projects";

export type SolutionLine = {
  id: string;
  title: string;
  text: string;
  includes: string[];
  /** Tipos de proyecto que ilustran esta línea. */
  relatedKinds: ProjectKind[];
};

export const solutionsPage = {
  title: "Energía solar fotovoltaica para empresas, fincas e industrias",
  lead: "Diseñamos e implementamos sistemas solares a la medida, optimizando recursos y generando ahorro, eficiencia y sostenibilidad. Lo hacemos de punta a punta: desde el diagnóstico hasta la legalización.",
};

export const solutionLines: SolutionLine[] = [
  {
    id: "ingenieria",
    title: "Ingeniería fotovoltaica",
    text: "Diseñamos sistemas fotovoltaicos según las necesidades del proyecto, desde la evaluación técnica hasta los planos de ingeniería.",
    includes: [
      "Diagnóstico energético y estudio de cargas",
      "Diseño eléctrico y dimensionamiento",
      "Diseño del sistema de puesta a tierra (SPT)",
      "Sistema de protección contra descargas atmosféricas",
      "Memorias de cálculo y diagramas unifilares",
    ],
    relatedKinds: ["diseno", "generacion-distribuida"],
  },
  {
    id: "suministro-instalacion",
    title: "Suministro e instalación",
    text: "Suministramos equipos confiables y ejecutamos el montaje con criterios técnicos y de seguridad, con atención a cada etapa de la instalación.",
    includes: [
      "Suministro de paneles, inversores y estructura",
      "Instalación especializada",
      "Pruebas y validaciones",
      "Puesta en marcha",
    ],
    relatedKinds: ["on-grid"],
  },
  {
    id: "legalizacion-mantenimiento",
    title: "Legalización y mantenimiento",
    text: "Acompañamos la legalización ante el operador de red y mantenemos los sistemas para una operación segura y confiable.",
    includes: [
      "Trámites y radicación ante el operador de red",
      "Acompañamiento hasta la aprobación",
      "Mantenimiento preventivo y correctivo",
      "Soporte técnico durante la operación",
    ],
    relatedKinds: ["on-grid", "generacion-distribuida"],
  },
  {
    id: "almacenamiento-parques",
    title: "Almacenamiento BESS y parques solares",
    text: "Integramos almacenamiento con baterías y desarrollamos parques solares de generación distribuida para distintos requerimientos energéticos.",
    includes: [
      "Sistemas híbridos con baterías de litio",
      "Almacenamiento BESS",
      "Análisis del terreno, la radiación solar y las necesidades energéticas",
      "Parques solares y generación distribuida a escala de MW",
    ],
    relatedKinds: ["hibrido", "generacion-distribuida"],
  },
];

export const audiences = [
  {
    title: "Empresas",
    text: "Convierta uno de sus gastos operativos más significativos en una inversión con costos predecibles.",
    bullets: [
      "Sistemas on grid sobre cubierta",
      "Legalización ante el operador de red",
      "Ejemplos: hoteles, colegios y comercio",
    ],
  },
  {
    title: "Fincas",
    text: "Energía propia para la operación rural, con sistemas on grid o híbridos con respaldo en baterías.",
    bullets: [
      "Sistemas híbridos con baterías de litio",
      "Respaldo ante cortes del servicio",
      "Diseño según la carga real de la finca",
    ],
  },
  {
    title: "Industrias",
    text: "Sistemas de mayor escala y generación distribuida para reducir la exposición a alzas y variaciones del mercado.",
    bullets: [
      "Generación distribuida a escala de MW",
      "Almacenamiento BESS",
      "Ingeniería de detalle, SPT y protecciones",
    ],
  },
];
