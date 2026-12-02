const dayFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" });

const bogotaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" });

/** Fecha de hoy en Colombia, como "2026-01-10". */
export function todayInBogota() {
  return bogotaDay.format(new Date());
}

/** "2026-01-10" como "10 de enero de 2026". Es un día, no un momento: no depende de la hora. */
export function formatDay(day: string) {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}
