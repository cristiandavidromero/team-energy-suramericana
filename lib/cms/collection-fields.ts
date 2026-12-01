import { checkBillPairs, type BillPair } from "@/lib/bill-comparison";
import { youtubeId } from "@/lib/youtube";

import type { FieldIssue, Values } from "./fields";
import { choice, date, defineFields, group, line, list, markdown, number, paragraph, photo, project, texts } from "./field-helpers";

// Campos de los contenidos de los que puede haber varios, y sus reglas propias.

const address = line("Dirección de la página", 80, { help: "Use minúsculas, números y guiones." });

const reviewed = date("Fecha de la última revisión", { help: "Cuándo comprobó que la información seguía siendo correcta." });

const authorization = group("Autorización", {
  fecha: date("Fecha de la autorización escrita"),
  soporte: line("Dónde está guardada", 200, {
    help: "Indique el lugar privado donde está el documento. No lo suba aquí: los archivos de la biblioteca son públicos.",
  }),
}, { help: "Estos datos no se muestran en el sitio.", private: true });

const sources = list(
  "Fuentes",
  "Fuente",
  { titulo: line("Título", 200), url: line("Enlace", 300, { help: "Debe empezar con https://" }) },
  { help: "Agregue la fuente de cada norma y dato técnico.", maxItems: 20 },
);

export function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const sourceIssues = (data: { fuentes: { url: string }[] }): FieldIssue[] =>
  data.fuentes.flatMap(({ url }, i) =>
    url && !isHttpsUrl(url) ? [{ path: ["fuentes", i, "url"], message: `Fuente ${i + 1}: el enlace debe empezar con https://` }] : [],
  );

/* ---------- Productos ---------- */

export const productFields = defineFields({
  nombre: line("Nombre", 120),
  slug: address,
  tipo: line("Tipo de producto", 80),
  resumen: paragraph("Resumen", 300),
  destacado: group(
    "Dato principal",
    { valor: line("Valor", 20), unidad: line("Unidad", 12), dato: line("Qué es", 40) },
    { optional: true, help: "Por ejemplo: 3.000, W y Potencia. Use solo datos de la ficha técnica." },
  ),
  precio: number("Precio total, con impuestos", 1, 10_000_000_000, {
    optional: true,
    integer: true,
    unit: "COP",
    help: "Si lo deja vacío, se muestra «Precio por cotización».",
  }),
  caracteristicas: texts("Características", "Característica"),
  usos: texts("Usos", "Uso"),
  entradas: texts("Entradas", "Entrada", { help: "Forman el esquema de conexión.", max: 60, maxItems: 6 }),
  salidas: texts("Salidas", "Salida", { max: 60, maxItems: 6 }),
  ficha: list("Ficha técnica", "Dato", { dato: line("Dato", 80), valor: line("Valor", 200) }, { maxItems: 40 }),
  fotos: list("Fotos", "Foto", { foto: photo("Foto") }, { minItems: 1, maxItems: 12 }),
  nota_fotos: line("Nota de las fotos", 200, { optional: true }),
  texto: markdown("Más información", { optional: true }),
  revisado: reviewed,
});

/* ---------- Academia ---------- */

export const articleFields = defineFields({
  titulo: line("Título", 120),
  slug: address,
  resumen: paragraph("Resumen", 300),
  diagrama: choice(
    "Diagrama de la portada",
    { sistema: "Partes de un sistema", "dia-solar": "Un día de energía solar", tipos: "Tipos de sistema" },
    { optional: true },
  ),
  texto: markdown("Texto del artículo"),
  fuentes: sources,
  revisado: reviewed,
});

export const articleIssues = (data: Values<typeof articleFields>) => sourceIssues(data);

export const videoFields = defineFields({
  titulo: line("Título", 120),
  resumen: paragraph("Resumen", 300),
  youtube: line("Enlace de YouTube", 200),
  revisado: reviewed,
});

export function videoIssues({ youtube }: Values<typeof videoFields>): FieldIssue[] {
  return youtube && !youtubeId(youtube)
    ? [{ path: ["youtube"], message: "Enlace de YouTube: pegue el enlace de un video" }]
    : [];
}

const shortList = (label: string, item: string) => texts(label, item, { maxItems: 30 });

export const courseFields = defineFields({
  nombre: line("Nombre", 120),
  slug: address,
  resumen: paragraph("Resumen", 300),
  modalidad: choice("Modalidad", {
    Presencial: "Presencial",
    Virtual: "Virtual",
    "Presencial y virtual": "Presencial y virtual",
  }),
  lugar: line("Lugar", 160),
  inicio: date("Primer día"),
  fin: date("Último día", { optional: true }),
  horario: line("Horario", 120),
  duracion: line("Duración", 80),
  inscripciones: choice("Inscripciones", { abiertas: "Abiertas", cerradas: "Cerradas" }),
  cierre: date("Último día para inscribirse", { help: "Al terminar este día en Colombia, se cierran solas." }),
  cupos: number("Cupos", 1, 10_000, { optional: true, integer: true, help: "El sitio no cuenta los inscritos." }),
  precio: number("Precio total por persona, con impuestos", 0, 1_000_000_000, {
    optional: true,
    integer: true,
    unit: "COP",
    help: "Escriba 0 si es gratis. Si lo deja vacío, se muestra «Precio por confirmar».",
  }),
  dirigido_a: shortList("A quién va dirigido", "Público"),
  temario: shortList("Temario", "Tema"),
  requisitos: shortList("Requisitos", "Requisito"),
  incluye: shortList("Qué incluye", "Elemento"),
  texto: markdown("Más información", { optional: true }),
  revisado: reviewed,
});

export function courseIssues({ inicio, fin, cierre }: Values<typeof courseFields>): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (fin && inicio && fin < inicio) issues.push({ path: ["fin"], message: "Último día: no puede ser antes del primero" });
  if (cierre && inicio && cierre > inicio) {
    issues.push({ path: ["cierre"], message: "Último día para inscribirse: no puede ser después del primer día del curso" });
  }
  return issues;
}

/* ---------- Facturas antes y después ---------- */

const bill = (label: string) =>
  group(label, {
    desde: date("Desde"),
    hasta: date("Hasta"),
    kwh: number("Energía tomada de la red", 0, 100_000_000, { unit: "kWh" }),
    valor: number("Valor del servicio de energía", 0, 100_000_000_000, {
      unit: "COP",
      help: "Sin aseo, alumbrado, intereses, financiaciones ni saldos anteriores.",
    }),
  });

export const resultFields = defineFields({
  titulo: line("Título", 120, { help: "Use el nombre del cliente solo si lo autorizó." }),
  slug: line("Dirección dentro de la página", 80, { help: "Use minúsculas, números y guiones." }),
  proyecto: project("Proyecto", {
    optional: true,
    help: "Enlaza la ficha del proyecto. Déjelo vacío si el cliente pidió no ser identificado.",
  }),
  autorizacion: authorization,
  inicio_operacion: date("Día en que el sistema empezó a operar"),
  comparaciones: list(
    "Comparaciones",
    "Comparación",
    { antes: bill("Factura de antes"), despues: bill("Factura de después") },
    { help: "Compare períodos de la misma época. Los promedios y los porcentajes se calculan solos.", minItems: 1, maxItems: 36 },
  ),
  soportes: list(
    "Imágenes de las facturas",
    "Imagen",
    { foto: photo("Imagen") },
    { help: "Son públicas. Antes de subirlas, oculte todos los datos personales y los códigos.", maxItems: 12 },
  ),
  texto: markdown("Qué influyó en los resultados", { optional: true }),
  revisado: reviewed,
});

const pairLabel = (path: (string | number)[]) => {
  const [, index, side] = path;
  if (typeof index !== "number") return "Comparaciones";
  return `Comparación ${index + 1}${side === "antes" ? ", antes" : side === "despues" ? ", después" : ""}`;
};

export function resultIssues({ comparaciones, inicio_operacion }: Values<typeof resultFields>): FieldIssue[] {
  const complete = comparaciones.filter(
    (pair): pair is typeof pair & BillPair =>
      [pair.antes, pair.despues].every((b) => b.desde && b.hasta && b.kwh !== null && b.valor !== null),
  );
  // Los datos que faltan ya aparecen en la lista: las reglas se revisan cuando esté todo.
  if (!inicio_operacion || complete.length !== comparaciones.length) return [];
  return checkBillPairs(complete, inicio_operacion).map(({ path, message }) => ({
    path,
    message: `${pairLabel(path)}: ${message.replaceAll("inicio_operacion", "el día en que empezó a operar")}`,
  }));
}

/* ---------- Noticias y testimonios ---------- */

export const newsFields = defineFields({
  titulo: line("Título", 140),
  slug: address,
  fecha: date("Fecha de la noticia"),
  resumen: paragraph("Resumen", 300),
  foto: photo("Foto", { optional: true }),
  texto: markdown("Texto"),
  fuentes: sources,
});

export const newsIssues = (data: Values<typeof newsFields>) => sourceIssues(data);

export const testimonialFields = defineFields({
  texto: paragraph("Testimonio", 600, { help: "Copie las palabras de la persona, sin cambiarlas ni completarlas." }),
  nombre: line("Nombre", 80),
  cargo: line("Cargo y empresa", 120, { optional: true }),
  proyecto: project("Proyecto", { optional: true }),
  foto: photo("Foto de la persona", { optional: true, help: "La autorización también debe incluir la foto." }),
  autorizacion: authorization,
});
