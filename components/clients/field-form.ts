import type { EditorContext } from "@/components/cms/content-fields";
import { draftSchema, fromFormValues, type AnyValues, type Fields } from "@/lib/cms/fields";

/** Los datos privados nunca usan la biblioteca de fotos del sitio, porque es pública. */
export const noLibrary: EditorContext = { library: [], canUpload: false, onUploaded: () => {}, projects: [] };

/** Convierte el formulario en datos y revisa los mismos límites del servidor. */
export function readFields(fields: Fields, form: AnyValues): { data: AnyValues } | { error: string } {
  const { data, issues } = fromFormValues(fields, form);
  if (issues.length > 0) return { error: `${issues[0].message}.` };
  const checked = draftSchema(fields).safeParse(data);
  return checked.success
    ? { data: checked.data as AnyValues }
    : { error: checked.error.issues[0]?.message ?? "Revise los datos." };
}
