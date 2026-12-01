// Reglas y cálculos de las facturas antes y después. Los usan los archivos de
// texto y el CMS. Los porcentajes siempre se calculan; nunca se escriben a mano.

const DAY = 24 * 60 * 60 * 1000;
/** Los promedios se muestran cada 30 días, porque los períodos no siempre duran lo mismo. */
const BASE_DAYS = 30;
const MAX_PERIOD_DAYS = 70;
const MAX_LENGTH_GAP = 7;
const MAX_SEASON_GAP = 20;
const YEAR_DAYS = 365.25;

export type Bill = {
  desde: string;
  hasta: string;
  /** Energía tomada de la red, en kWh. */
  kwh: number;
  /** Valor del servicio de energía, en pesos. */
  valor: number;
};

export type BillPair = { antes: Bill; despues: Bill };

export const billTime = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Días del período, contando el primero y el último. */
export function billDays({ desde, hasta }: Pick<Bill, "desde" | "hasta">) {
  return Math.round((billTime(hasta) - billTime(desde)) / DAY) + 1;
}

/** Problemas de la comparación. `path` empieza en `comparaciones`. */
export function checkBillPairs(pairs: readonly BillPair[], inicioOperacion: string) {
  const issues: { path: (string | number)[]; message: string }[] = [];
  const issue = (path: (string | number)[], message: string) => issues.push({ path: ["comparaciones", ...path], message });

  pairs.forEach(({ antes, despues }, i) => {
    for (const [name, bill] of Object.entries({ antes, despues })) {
      const days = billDays(bill);
      if (days < 1 || days > MAX_PERIOD_DAYS) {
        issue([i, name], `el período debe durar entre 1 y ${MAX_PERIOD_DAYS} días; revise las fechas`);
      }
    }
    if (antes.kwh === 0 || antes.valor === 0) {
      issue([i, "antes"], "los kWh y el valor deben ser mayores que 0");
    }
    if (antes.hasta >= inicioOperacion) {
      issue([i, "antes"], "el período debe terminar antes de inicio_operacion");
    }
    if (despues.desde < inicioOperacion) {
      issue([i, "despues"], "el período debe empezar desde inicio_operacion o después");
    }
    if (Math.abs(billDays(antes) - billDays(despues)) > MAX_LENGTH_GAP) {
      issue([i], `la duración de los dos períodos no puede diferir en más de ${MAX_LENGTH_GAP} días`);
    }
    const gap = (billTime(despues.desde) - billTime(antes.desde)) / DAY;
    const years = Math.max(1, Math.round(gap / YEAR_DAYS));
    if (Math.abs(gap - years * YEAR_DAYS) > MAX_SEASON_GAP) {
      issue([i], "los dos períodos deben ser de la misma época, en años distintos");
    }
  });

  for (const side of ["antes", "despues"] as const) {
    const bills = pairs.map((pair) => pair[side]).sort((a, b) => a.desde.localeCompare(b.desde));
    if (bills.some((bill, i) => i > 0 && bill.desde <= bills[i - 1].hasta)) {
      issue([], `hay facturas repetidas o con fechas que se cruzan en "${side}"`);
    }
  }
  return issues;
}

/** Promedio cada 30 días, antes y después, y su cambio en porcentaje (negativo si bajó). */
export type Comparison = { before: number; after: number; change: number };

export function compareBills(pairs: readonly BillPair[], field: "kwh" | "valor"): Comparison {
  const average = (side: "antes" | "despues") => {
    const bills = pairs.map((pair) => pair[side]);
    const total = bills.reduce((sum, bill) => sum + bill[field], 0);
    const days = bills.reduce((sum, bill) => sum + billDays(bill), 0);
    return (total / days) * BASE_DAYS;
  };
  const before = average("antes");
  const after = average("despues");
  return { before, after, change: ((after - before) / before) * 100 };
}
