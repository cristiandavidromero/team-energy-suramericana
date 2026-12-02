import { z } from "zod";

import { paymentKinds, type PaymentKind } from "./kinds";

// Pagos de un proyecto. Son informativos: la fuente oficial es la contabilidad
// de la empresa (D12). No hay pagos en línea.

export const paymentKindLabel: Record<PaymentKind, string> = {
  valor_acordado: "Valor acordado",
  ajuste: "Ajuste",
  pago: "Pago confirmado",
};

/** Hasta diez billones de pesos. */
const MAX_AMOUNT = 10_000_000_000_000;

export const paymentEntrySchema = z
  .strictObject({
    kind: z.enum(paymentKinds, "Elija el tipo de movimiento."),
    amount: z
      .number("Escriba el valor.")
      .int("Escriba el valor en pesos, sin centavos.")
      .refine((value) => value !== 0, "El valor no puede ser 0.")
      .refine((value) => Math.abs(value) <= MAX_AMOUNT, "Revise el valor."),
    occurredOn: z.iso.date("Escriba la fecha."),
    concept: z.string().trim().min(3, "Escriba el concepto.").max(200, "Use máximo 200 caracteres."),
    reference: z.string().trim().max(80, "Use máximo 80 caracteres."),
  })
  .refine((entry) => entry.kind === "ajuste" || entry.amount > 0, {
    message: "Solo un ajuste puede ser negativo.",
    path: ["amount"],
  });

export type PaymentEntryInput = z.input<typeof paymentEntrySchema>;

/** "1.250.000", "$ 1.250.000" o "-50.000" como número. `undefined` si no es un valor válido. */
export function parsePesos(text: string): number | undefined {
  const clean = text.replace(/[$\s\u00a0]/g, "").replace(/\.(?=\d{3}(?:\.|$))/g, "");
  if (!/^-?\d{1,14}$/.test(clean)) return undefined;
  return Number(clean);
}

const pesos = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

/** "$ 1.250.000" o "−$ 50.000". */
export function formatPesos(value: number) {
  const text = `$\u00a0${pesos.format(Math.abs(value))}`;
  return value < 0 ? `−${text}` : text;
}

export type Totals = { agreed: number; adjustments: number; paid: number; balance: number };

/** Saldo = valor acordado + ajustes − pagos confirmados. Las anulaciones ya vienen con signo contrario. */
export function paymentTotals(entries: readonly { kind: PaymentKind; amount: number }[]): Totals {
  const sum = (kind: PaymentKind) =>
    entries.filter((entry) => entry.kind === kind).reduce((total, entry) => total + entry.amount, 0);
  const agreed = sum("valor_acordado");
  const adjustments = sum("ajuste");
  const paid = sum("pago");
  return { agreed, adjustments, paid, balance: agreed + adjustments - paid };
}
