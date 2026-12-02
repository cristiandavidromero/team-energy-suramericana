// Series de generación. Un día sin lectura es "sin datos" (null), nunca 0.

export type Reading = { day: string; wh: number };
export type DayPoint = { day: string; wh: number | null };
export type MonthPoint = { month: string; wh: number; days: number; daysInMonth: number };

const addDays = (day: string, amount: number) => {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
};

/** Los últimos `count` días hasta `today` (incluido), con null donde falta la lectura. */
export function lastDays(readings: readonly Reading[], today: string, count = 30): DayPoint[] {
  const byDay = new Map(readings.map((reading) => [reading.day, reading.wh]));
  return Array.from({ length: count }, (_, index) => {
    const day = addDays(today, index - count + 1);
    return { day, wh: byDay.get(day) ?? null };
  });
}

/** Total de cada mes con lecturas, del más reciente al más antiguo. */
export function monthlyTotals(readings: readonly Reading[]): MonthPoint[] {
  const months = new Map<string, MonthPoint>();
  for (const { day, wh } of readings) {
    const month = day.slice(0, 7);
    const [year, monthNumber] = month.split("-").map(Number);
    const current = months.get(month) ?? { month, wh: 0, days: 0, daysInMonth: new Date(Date.UTC(year, monthNumber, 0)).getUTCDate() };
    current.wh += wh;
    current.days += 1;
    months.set(month, current);
  }
  return [...months.values()].sort((a, b) => b.month.localeCompare(a.month));
}

export function generationSummary(readings: readonly Reading[], today: string) {
  // Hoy todavía no termina: la gráfica y los 30 días llegan hasta ayer.
  const window = lastDays(readings, addDays(today, -1), 30);
  const month = readings.filter((reading) => reading.day.slice(0, 7) === today.slice(0, 7));
  const known = window.filter((point) => point.wh !== null);
  const sorted = readings.map((reading) => reading.day).sort();
  const lastDay = sorted.at(-1);
  return {
    window,
    /** Suma de los días con lectura; `missing` dice cuántos faltan. */
    last30: { wh: known.reduce((sum, point) => sum + point.wh!, 0), missing: window.length - known.length },
    /** `null`: el mes no tiene lecturas todavía (sin datos, no 0). */
    thisMonth: month.length ? month.reduce((sum, item) => sum + item.wh, 0) : null,
    total: readings.reduce((sum, reading) => sum + reading.wh, 0),
    firstDay: sorted[0],
    lastDay,
    /** Sin lecturas de los últimos tres días. */
    stale: lastDay === undefined || lastDay < addDays(today, -3),
    months: monthlyTotals(readings),
  };
}

const kwh = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const mwh = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 });

/** 12500 Wh → "12,5 kWh"; desde 10.000 kWh, en MWh. */
export function formatEnergy(wh: number) {
  const value = wh / 1000;
  return value >= 10_000 ? `${mwh.format(value / 1000)} MWh` : `${kwh.format(value)} kWh`;
}
