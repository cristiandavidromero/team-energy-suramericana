import { kindLabel } from "@/lib/projects";

import { choice, choices, clip, date, defineFields, group, line, list, number, paragraph, photo, project, seo, texts } from "./field-helpers";

// Campos de las secciones fijas: hay una sola de cada una.

export const serviceIcons = {
  medidor: "Medidor",
  regla: "Regla",
  paquete: "Paquete",
  casco: "Casco",
  rayo: "Rayo",
  soporte: "Salvavidas",
} as const;

const titleAndText = { titulo: line("Título"), texto: paragraph("Texto") };

export const companyFields = defineFields({
  telefono: line("Teléfono y WhatsApp", 13, { help: "Con +57 y sin espacios. Ejemplo: +573001234567." }),
  correo: line("Correo", 120, { help: "Es el correo que se muestra. No cambia a dónde llegan los formularios." }),
  direccion: group("Dirección", {
    calle: line("Calle y número", 120),
    ciudad: line("Ciudad", 60),
    departamento: line("Departamento", 60),
  }),
  horario: line("Horario de atención", 80),
  mensaje_whatsapp: paragraph("Mensaje inicial de WhatsApp", 250),
  descripcion: paragraph("Descripción de la empresa", 300, { help: "Se usa en el pie de página y en los buscadores." }),
  titulo_buscadores: line("Título del Inicio en los buscadores", 100, { help: "El nombre de la empresa se agrega antes." }),
  temas: texts("Temas en los que trabaja la empresa", "Tema", { help: "Información para los buscadores.", max: 80 }),
  redes: list("Redes sociales", "Red", {
    red: choice("Red", { instagram: "Instagram", facebook: "Facebook" }),
    enlace: line("Enlace", 200, { help: "Debe empezar con https://" }),
  }, { maxItems: 2 }),
  cierre: group("Llamado al final de cada página", {
    etiqueta: line("Texto pequeño", 60),
    titulo: line("Título"),
  }),
});

export const homeFields = defineFields({
  portada: group("Portada", {
    etiqueta: line("Texto pequeño", 80),
    lineas: texts("Líneas del título", "Línea", { max: 24, minItems: 1, maxItems: 4, help: "El título se muestra línea por línea. La última puede terminar en punto." }),
    texto: paragraph("Texto", 300),
    etapas: texts("Etapas", "Etapa", { max: 30, maxItems: 5 }),
    video: clip("Video de fondo"),
  }),
  impacto: group("Cifras", {
    titulo: line("Título"),
    texto: paragraph("Texto", 250, { help: "Si menciona la potencia de un proyecto, revise que coincida con su ficha. Este texto no se actualiza solo." }),
    principal: group("Recuadro grande", {
      proyecto: project("Proyecto"),
      etiqueta: line("Tipo de proyecto", 60, { help: "El estado se agrega solo." }),
      foto: photo("Foto"),
    }),
    portafolio: group("Recuadro del portafolio", {
      titulo: line("Título", 80, { help: "El número de proyectos se calcula solo." }),
      texto: paragraph("Texto", 160),
    }),
    secundario: group("Recuadro del segundo proyecto", {
      proyecto: project("Proyecto", { help: "Muestra su potencia dividida entre 1.000." }),
      unidad: choice("Unidad", { MW: "MW", MWp: "MWp" }, { help: "MW y MWp no son lo mismo. Compruebe cuál corresponde en la ficha técnica." }),
      foto: photo("Foto"),
    }),
    vida_util: group("Recuadro de vida útil", {
      titulo: line("Título", 80),
      anios: number("Años", 1, 50, { integer: true }),
      texto: line("Texto"),
    }),
    clientes: group("Recuadro de clientes", { texto: line("Texto", 80), foto: photo("Foto") }),
    calculadora: line("Texto del enlace a la calculadora", 80),
  }),
  calculadora: group("Introducción de la calculadora", { etiqueta: line("Texto pequeño", 80), ...titleAndText }),
  contexto: group("Por qué energía solar", {
    titulo: line("Título"),
    problema: paragraph("Problema", 300),
    respuesta: paragraph("Respuesta", 300),
    beneficios: list("Beneficios", "Beneficio", titleAndText, { maxItems: 6 }),
    cifras: group("Cifras", {
      titulo: line("Título"),
      filas: list("Cifras", "Cifra", { valor: line("Valor", 30), texto: line("Qué mide") }, { maxItems: 8 }),
      fuente_corta: line("Fuente, versión corta", 80),
      fuente: line("Fuente completa", 200, {
        help: "Es obligatoria. Si cambia las cifras, revise las dos fuentes.",
      }),
    }),
  }),
  publicos: group("Tipos de cliente", { etiqueta: line("Texto pequeño", 80), titulo: line("Título") }),
  servicios: group("Servicios", {
    ...titleAndText,
    lista: list("Servicios", "Servicio", { icono: choice("Ícono", serviceIcons), ...titleAndText }, { maxItems: 9 }),
    otros: texts("También desarrollamos", "Servicio", {
      max: 80,
      maxItems: 6,
      help: "Escríbalos en minúscula: se unen en una frase.",
    }),
  }),
  videos: group("Videos", {
    etiqueta: line("Texto pequeño", 80),
    ...titleAndText,
    lista: list("Videos", "Video", { video: clip("Video"), titulo: line("Título"), texto: line("Texto debajo", 200) }, { maxItems: 6 }),
  }),
  proceso: group("Proceso", {
    ...titleAndText,
    frase: paragraph("Frase", 300),
    pasos: list("Pasos", "Paso", titleAndText, { minItems: 2, maxItems: 9 }),
  }),
  garantias: list("Garantías", "Garantía", titleAndText, { maxItems: 6 }),
});

export const solutionsFields = defineFields({
  titulo: line("Título"),
  texto: paragraph("Introducción"),
  lineas: list("Líneas de servicio", "Línea", {
    ancla: line("Dirección dentro de la página", 60, { help: "Minúsculas, números y guiones. Ejemplo: ingenieria." }),
    titulo: line("Título"),
    texto: paragraph("Texto"),
    incluye: texts("Qué incluye", "Punto", { minItems: 1 }),
    tipos: choices("Proyectos de ejemplo", kindLabel, "Muestra proyectos publicados de estos tipos."),
  }, { minItems: 1, maxItems: 8 }),
  titulo_publicos: line("Título de los tipos de cliente", 80),
  publicos: list("Tipos de cliente", "Tipo de cliente", {
    titulo: line("Nombre", 40),
    texto: paragraph("Texto", 300),
    puntos: texts("Puntos", "Punto", { maxItems: 6 }),
    foto: photo("Foto"),
  }, { help: "También aparecen en el Inicio.", minItems: 1, maxItems: 6 }),
  buscadores: seo,
});

export const projectsPageFields = defineFields({
  ...titleAndText,
  buscadores: seo,
});

export const aboutFields = defineFields({
  titulo: line("Título"),
  texto: paragraph("Introducción"),
  empresa: paragraph("Nuestra empresa", 800),
  proposito: paragraph("Propósito", 300),
  mision: paragraph("Misión"),
  vision: paragraph("Visión"),
  valores: list("Valores", "Valor", titleAndText, { maxItems: 8 }),
  video: group("Video de presentación", { video: clip("Video"), titulo: line("Título"), nota: line("Nota debajo", 80) }),
  foto_equipo: photo("Foto del equipo"),
  titulo_equipo: line("Título del equipo", 100),
  frase_equipo: paragraph("Frase del equipo", 250),
  equipo: list("Personas del equipo", "Persona", {
    nombre: line("Nombre", 80),
    cargo: line("Cargo", 80),
    descripcion: paragraph("Descripción", 300, { optional: true }),
    foto: photo("Foto", { optional: true }),
    autorizacion: date("Fecha en que autorizó publicar sus datos", {
      help: "Guarde la autorización escrita en un lugar privado. Esta fecha no se muestra en el sitio.",
      private: true,
    }),
  }, { help: "Es opcional. Si una persona retira su autorización, quítela y publique el cambio.", maxItems: 30 }),
  buscadores: seo,
});

export const contactFields = defineFields({
  titulo: line("Título"),
  texto: paragraph("Introducción"),
  foto: photo("Foto"),
  pie_foto: line("Texto debajo de la foto", 120),
  buscadores: seo,
});

export const entitiesFields = defineFields({
  ...titleAndText,
  lista: list("Entidades", "Entidad", {
    nombre: line("Nombre", 100),
    logo: photo("Logo", { help: "Súbalo como logo con fondo transparente. El sitio lo muestra en blanco." }),
  }, { help: "Confirme que la empresa puede usar cada logo.", maxItems: 24 }),
});

export const catalogPageFields = defineFields({
  titulo: line("Título"),
  texto: paragraph("Introducción"),
  ayuda: group("Ayuda para elegir", { ...titleAndText, whatsapp: paragraph("Mensaje de WhatsApp", 250) }),
  buscadores: seo,
});

const academySection = {
  ...titleAndText,
  vacio: line("Mensaje si no hay contenido", 200),
  buscadores: seo,
};

export const academyPageFields = defineFields({
  portada: group("Portada", { ...titleAndText, buscadores: seo }),
  articulos: group("Artículos", { ...academySection, aviso: paragraph("Aviso al final", 400) }),
  videos: group("Videos", academySection),
  cursos: group("Cursos", {
    ...academySection,
    preinscripcion: group("Preinscripción", { ...titleAndText, cerradas: line("Mensaje cuando están cerradas") }),
    solicitud: group("Solicitud de capacitación", titleAndText),
  }),
});

export const resultsPageFields = defineFields({
  titulo: line("Título"),
  texto: paragraph("Introducción"),
  enlace: line("Texto de los enlaces", 60),
  metodo: group("Cómo se hace la comparación", {
    titulo: line("Título"),
    puntos: texts("Puntos", "Punto", { max: 400, minItems: 1, maxItems: 8 }),
  }),
  aviso: paragraph("Aviso sobre los resultados", 600, { help: "Explique que los resultados no son una garantía." }),
  buscadores: seo,
});

export const newsPageFields = defineFields({
  titulo: line("Título"),
  texto: paragraph("Introducción"),
  buscadores: seo,
});

export const calculatorFields = defineFields({
  factura: number("Factura mensual inicial", 50_000, 500_000_000, { integer: true, unit: "COP" }),
  factura_min: number("Factura mínima", 10_000, 500_000_000, { integer: true, unit: "COP" }),
  factura_max: number("Factura máxima", 100_000, 1_000_000_000, { integer: true, unit: "COP" }),
  tarifa: number("Tarifa de referencia", 100, 5_000, { unit: "COP/kWh" }),
  cobertura: number("Cobertura inicial", 10, 100, { integer: true, unit: "%" }),
  horas_sol: number("Horas solares pico", 2, 8, { unit: "horas al día" }),
  lugar: line("Lugar de referencia de las horas solares", 60),
  rendimiento: number("Rendimiento del sistema", 0.5, 1, { help: "Entre 0,5 y 1. Por ejemplo, 0,8 es el 80 %." }),
  panel: number("Potencia de un panel", 100, 1_000, { integer: true, unit: "W" }),
  area: number("Área por kWp", 2, 20, { unit: "m²" }),
  emisiones: number("Emisiones de la red", 0, 1.5, { unit: "kg de CO₂ por kWh" }),
  fuente: paragraph("Fuente de los valores", 500, { help: "Documento, entidad y fecha de publicación. No se muestra en el sitio.", private: true }),
  fecha_fuente: date("Fecha en que se consultó la fuente", { private: true }),
  motivo: paragraph("Motivo del cambio", 300, { help: "Queda en el historial. No se muestra en el sitio.", private: true }),
});
