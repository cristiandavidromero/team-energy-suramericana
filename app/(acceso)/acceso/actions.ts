"use server";

import { headers } from "next/headers";

import { toActionResult, type ActionResult } from "@/lib/server/action";
import { isPlatformConfigured } from "@/lib/server/db";
import { ServiceError } from "@/lib/server/errors";
import { acceptInvitation, getInvitationStatus, type InvitationStatus } from "@/lib/server/invitations";
import { clientIp, consumeLimit } from "@/lib/server/limits";
import { getCurrentAccess, homeFor } from "@/lib/server/session";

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

/** Estado del enlace, para no mostrar el formulario si ya se usó o venció. */
export async function checkInvitationAction(token: string): Promise<ActionResult<InvitationStatus>> {
  return toActionResult(async () => {
    if (!isPlatformConfigured()) throw new ServiceError("no_disponible", "La plataforma no está disponible.");
    const ip = clientIp(await headers());
    if (!(await consumeLimit(`invitacion-estado:${ip}`, 30, 15 * 60 * 1000))) {
      throw new ServiceError("demasiados_intentos", "Demasiados intentos. Espere 15 minutos.");
    }
    return getInvitationStatus(String(token));
  });
}

/** Después de la contraseña: si la persona debe activar el segundo factor, se lo muestra de una vez. */
export async function mustActivateSecondFactorAction(): Promise<boolean> {
  const access = await getCurrentAccess();
  return access !== undefined && access !== null && homeFor(access) === "/acceso/activar";
}
