// Textos del Inicio. Fuente: brochure 2026 (docs/brief.md §3 y §4).

import {
  GaugeIcon,
  HardHatIcon,
  LifeBuoyIcon,
  PackageIcon,
  RulerIcon,
  ZapIcon,
} from "lucide-react";

export const hero = {
  kicker: "Ingeniería solar desde Yopal, Casanare",
  title: "Más control sobre la energía de su empresa.",
  /** El título en líneas, para el revelado línea por línea. */
  titleLines: ["Más control", "sobre la energía", "de su empresa."],
  lead: "Diseñamos, suministramos, instalamos y ponemos en marcha sistemas solares fotovoltaicos para empresas, fincas e industrias.",
  pillars: ["Ingeniería", "Suministro", "Instalación", "Puesta en marcha"],
};

export const whySolar = {
  title: "Panorama energético y oportunidad comercial",
  statement:
    "El costo de la energía eléctrica continúa en aumento y representa uno de los gastos operativos más significativos para las empresas.",
  answer:
    "La energía solar fotovoltaica permite tomar el control de ese costo y convertirlo en una inversión estratégica.",
  benefits: [
    {
      title: "Costos predecibles",
      text: "Estabilidad financiera frente a las tarifas eléctricas.",
    },
    {
      title: "Independencia energética",
      text: "Menor exposición a alzas, cortes y variaciones del mercado.",
    },
    {
      title: "Sostenibilidad",
      text: "Reducción de emisiones y contribución a los objetivos ambientales.",
    },
    {
      title: "Rentabilidad comprobada",
      text: "Retorno de inversión en el corto plazo y una vida útil mínima de 25 años.",
    },
  ],
  context: {
    title: "El contexto en Colombia",
    rows: [
      { value: "−10 %", label: "Reducción del consumo energético frente al escenario tendencial" },
      { value: "1.688 PJ", label: "Ahorro potencial de energía por medidas de eficiencia energética" },
      { value: "87,22 MtCO₂", label: "Emisiones evitadas, potencial acumulado de las medidas" },
      { value: "−3,27 % al año", label: "Reducción anual de la intensidad energética proyectada hacia 2030" },
    ],
    source: "Cifras aproximadas con base en reportes y proyecciones UPME 2022–2030.",
  },
};

export const services = {
  title: "Soluciones integrales para su empresa",
  lead: "Diseñamos e implementamos soluciones fotovoltaicas adaptadas al consumo de su empresa, con foco en eficiencia, seguridad y resultados sostenibles.",
  items: [
    {
      icon: GaugeIcon,
      title: "Diagnóstico energético",
      text: "Evaluamos su consumo y operación para detectar oportunidades.",
    },
    {
      icon: RulerIcon,
      title: "Diseño e ingeniería",
      text: "Desarrollamos el sistema según sus necesidades y objetivos.",
    },
    {
      icon: PackageIcon,
      title: "Suministro de equipos",
      text: "Proveemos equipos confiables para una integración eficiente.",
    },
    {
      icon: HardHatIcon,
      title: "Instalación especializada",
      text: "Ejecutamos el montaje con criterios técnicos y de seguridad.",
    },
    {
      icon: ZapIcon,
      title: "Puesta en marcha",
      text: "Realizamos pruebas y validaciones para asegurar el correcto funcionamiento.",
    },
    {
      icon: LifeBuoyIcon,
      title: "Acompañamiento técnico",
      text: "Brindamos soporte durante la operación y el desarrollo del sistema.",
    },
  ],
  // En minúscula de oración: se insertan dentro de una frase.
  also: ["almacenamiento BESS", "parques solares", "legalización ante el operador de red"],
};

export const projectsIntro = {
  title: "Proyectos que generan confianza",
  lead: "Cada instalación es el reflejo de nuestro compromiso con la calidad, la seguridad y la eficiencia. Hemos trabajado en diferentes sectores, adaptando cada solución a las necesidades de cada cliente.",
};

export const process = {
  title: "Un proceso claro, técnico y eficiente",
  lead: "Acompañamos a nuestros clientes desde la evaluación inicial hasta la entrega del sistema, manteniendo control y calidad en cada etapa.",
  quote:
    "Cada proyecto comienza con un análisis preciso y termina con una solución diseñada para generar ahorro, control y valor a largo plazo.",
  steps: [
    { title: "Evaluación", text: "Revisamos consumo, espacio e intención del proyecto." },
    { title: "Propuesta", text: "Presentamos una solución técnica y económica." },
    { title: "Ingeniería", text: "Definimos dimensionamiento, equipos y alcance." },
    { title: "Instalación", text: "Ejecutamos el montaje del sistema fotovoltaico." },
    { title: "Pruebas", text: "Verificamos funcionamiento, seguridad y desempeño." },
    { title: "Entrega", text: "Dejamos una solución lista para operar y generar valor." },
    { title: "Legalización", text: "Su proyecto, listo para funcionar." },
  ],
};

export const guarantees = [
  {
    title: "Calidad garantizada",
    text: "Equipos de alto rendimiento y estándar internacional.",
  },
  {
    title: "Instalación profesional",
    text: "Montaje seguro, ordenado y cumpliendo normativas.",
  },
  {
    title: "Acompañamiento continuo",
    text: "Soporte técnico y mantenimiento para el óptimo desempeño del sistema.",
  },
];
