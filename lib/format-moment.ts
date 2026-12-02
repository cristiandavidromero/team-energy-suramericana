const momentFormat = new Intl.DateTimeFormat("es-CO", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Bogota",
});

/** Fecha y hora de Colombia. */
export function formatMoment(date: Date) {
  return momentFormat.format(date);
}
