const dayFormat = new Intl.DateTimeFormat("es-CO", { dateStyle: "long", timeZone: "UTC" });

/** "2026-01-10" como "10 de enero de 2026". Es un día, no un momento: no depende de la hora. */
export function formatDay(day: string) {
  return dayFormat.format(new Date(`${day}T00:00:00Z`));
}
