"use server";

import { headers } from "next/headers";

import { toActionResult, type ActionResult } from "@/lib/server/action";
import { isPlatformConfigured } from "@/lib/server/db";
import { ServiceError } from "@/lib/server/errors";
import { acceptInvitation } from "@/lib/server/invitations";
import { clientIp, consumeLimit } from "@/lib/server/limits";

/** No exige sesión: el permiso es el código personal de la invitación. */
export async function acceptInvitationAction(input: {
  token: string;
  name: string;
  password: string;
}): Promise<ActionResult> {
  return toActionResult(async () => {
    if (!isPlatformConfigured()) throw new ServiceError("no_disponible", "La plataforma no está disponible.");
    const ip = clientIp(await headers());
    if (!(await consumeLimit(`invitacion:${ip}`, 10, 15 * 60 * 1000))) {
      throw new ServiceError("demasiados_intentos", "Demasiados intentos. Espere 15 minutos.");
    }
    await acceptInvitation(input);
  });
}
