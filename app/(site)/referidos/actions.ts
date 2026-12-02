"use server";

import { withinFormLimit } from "@/lib/form-email";
import { toActionResult } from "@/lib/server/action";
import { ServiceError } from "@/lib/server/errors";
import { submitApplication } from "@/lib/server/referrals";

/** Solicitud pública. Limita los envíos por IP; el campo `website` es una trampa para robots. */
export async function submitApplicationAction(input: Record<string, unknown>) {
  return toActionResult(async () => {
    if (input.website) return;
    if (!(await withinFormLimit("referidos"))) {
      throw new ServiceError("demasiados_intentos", "Envió muchas solicitudes. Intente de nuevo en unos minutos.");
    }
    const { website: _ignored, ...application } = input;
    void _ignored;
    await submitApplication(application);
  });
}
