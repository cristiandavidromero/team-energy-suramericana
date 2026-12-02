/** Texto de una opción de los campos, como "en_ejecucion" → "En ejecución". */
export function optionLabel(field: { options: Readonly<Record<string, string>> }, value: string) {
  return field.options[value] ?? "";
}
