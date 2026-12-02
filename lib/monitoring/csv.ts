// Lectura de los archivos de generación. Formato de la plantilla, una fila por día:
//
//   fecha;energia_kwh
//   2026-11-01;12,5
//
// Acepta coma, punto y coma o tabulador como separador; fechas AAAA-MM-DD o
// DD/MM/AAAA; y decimales con coma o punto. Nunca adivina: una fila dudosa se
// rechaza con su motivo.

export const MAX_CSV_BYTES = 1_000_000;
export const MAX_CSV_ROWS = 5000;

export const csvTemplate = "fecha;energia_kwh\n2026-11-01;12,5\n2026-11-02;13,1\n";

export type ParsedRow = { line: number; day: string; wh: number };
export type RowProblem = { line: number; message: string };

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/^"|"$/g, "");

function splitLine(line: string, separator: string) {
  return line.split(separator).map((cell) => cell.trim().replace(/^"|"$/g, "").trim());
}

/** Día válido del calendario, o `undefined`. */
export function parseDay(value: string): string | undefined {
  let year: number, month: number, day: number;
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  const local = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  if (iso) [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (local) [day, month, year] = [Number(local[1]), Number(local[2]), Number(local[3])];
  else return undefined;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "12,5" o "12.5" kWh → 12500 Wh. Sin separadores de miles: son ambiguos. */
export function parseKwh(value: string): number | undefined {
  if (!/^\d{1,9}(?:[.,]\d{1,3})?$/.test(value)) return undefined;
  return Math.round(Number(value.replace(",", ".")) * 1000);
}

export function parseGenerationCsv(text: string): { rows: ParsedRow[]; problems: RowProblem[] } {
  const lines = text.replace(/^﻿/, "").split(/\r\n|\n|\r/);
  const headerIndex = lines.findIndex((line) => line.trim() !== "");
  if (headerIndex === -1) return { rows: [], problems: [{ line: 1, message: "El archivo está vacío." }] };

  const header = lines[headerIndex];
  const separator = [";", "\t", ","].find((candidate) => header.includes(candidate)) ?? ";";
  const columns = splitLine(header, separator).map(normalize);
  const dateColumn = columns.indexOf("fecha");
  const energyColumn = columns.findIndex((column) => column === "energia_kwh" || column === "energia (kwh)");
  if (dateColumn === -1 || energyColumn === -1) {
    return {
      rows: [],
      problems: [{ line: headerIndex + 1, message: "La primera fila debe tener las columnas «fecha» y «energia_kwh». Use la plantilla." }],
    };
  }

  const rows: ParsedRow[] = [];
  const problems: RowProblem[] = [];
  for (let index = headerIndex + 1; index < lines.length; index++) {
    const line = lines[index];
    if (line.trim() === "") continue;
    const number = index + 1;
    if (rows.length + problems.length >= MAX_CSV_ROWS) {
      problems.push({ line: number, message: `El archivo tiene más de ${MAX_CSV_ROWS} filas. Divídalo en varios.` });
      break;
    }
    const cells = splitLine(line, separator);
    const day = parseDay(cells[dateColumn] ?? "");
    const wh = parseKwh(cells[energyColumn] ?? "");
    if (!day) problems.push({ line: number, message: "Fecha no válida. Use AAAA-MM-DD o DD/MM/AAAA." });
    else if (wh === undefined) problems.push({ line: number, message: "Energía no válida. Escriba los kWh sin separador de miles, por ejemplo 12,5." });
    else rows.push({ line: number, day, wh });
  }

  // Un día repetido en el mismo archivo es ambiguo: se rechazan todas sus filas.
  const count = new Map<string, number>();
  for (const row of rows) count.set(row.day, (count.get(row.day) ?? 0) + 1);
  const unique = rows.filter((row) => count.get(row.day) === 1);
  for (const row of rows.filter((item) => count.get(item.day)! > 1)) {
    problems.push({ line: row.line, message: `El día ${row.day} aparece más de una vez en el archivo.` });
  }
  return { rows: unique, problems: problems.sort((a, b) => a.line - b.line) };
}
