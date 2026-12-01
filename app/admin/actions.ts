"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import type { StaffRole } from "@/lib/roles";
import type { Actor } from "@/lib/server/access";
import { toActionResult, type ActionResult } from "@/lib/server/action";
import { inviteUser, revokeInvitation, type InviteInput } from "@/lib/server/invitations";
import { closeOtherSessions, confirmIdentity } from "@/lib/server/own-account";
import { requireActor } from "@/lib/server/session";
import { resetSecondFactor, setStaffRoles, setUserBlocked } from "@/lib/server/users";

// Cada servicio comprueba la sesión, el permiso y los datos. Aquí solo se lee
// quién hace la solicitud y se actualiza la página.

async function run(path: string, task: (actor: Actor, requestHeaders: Headers) => Promise<unknown>) {
  return toActionResult(async () => {
    const requestHeaders = await headers();
    await task(await requireActor(requestHeaders), requestHeaders);
    revalidatePath(path);
  });
}

export async function confirmIdentityAction(code: string): Promise<ActionResult> {
  return run("/admin/usuarios", (actor, requestHeaders) =>
    confirmIdentity(actor, requestHeaders, String(code).replace(/\s/g, "")),
  );
}

export async function inviteUserAction(input: InviteInput): Promise<ActionResult> {
  return run("/admin/usuarios", (actor) => inviteUser(actor, input));
}

export async function revokeInvitationAction(invitationId: string): Promise<ActionResult> {
  return run("/admin/usuarios", (actor) => revokeInvitation(actor, invitationId));
}

export async function setStaffRolesAction(userId: string, roles: StaffRole[]): Promise<ActionResult> {
  return run("/admin/usuarios", (actor) => setStaffRoles(actor, userId, roles));
}

export async function setUserBlockedAction(userId: string, blocked: boolean): Promise<ActionResult> {
  return run("/admin/usuarios", (actor) => setUserBlocked(actor, userId, blocked));
}

export async function resetSecondFactorAction(userId: string): Promise<ActionResult> {
  return run("/admin/usuarios", (actor) => resetSecondFactor(actor, userId));
}

export async function closeOtherSessionsAction(): Promise<ActionResult> {
  return run("/admin/cuenta", closeOtherSessions);
}
