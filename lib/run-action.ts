import type { ActionResult } from "@/lib/server/action";

/**
 * Ejecuta una Server Action sin perder la pantalla si falla la conexión: sin
 * esto, React cerraría la página y se perdería lo que la persona escribió.
 */
export async function runAction<T>(action: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await action();
  } catch {
    return {
      ok: false,
      code: "error",
      message: "No pudimos comunicarnos con el servidor. Revise su internet e intente de nuevo.",
    };
  }
}
