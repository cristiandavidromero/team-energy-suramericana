"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import type { StaffRole } from "@/lib/roles";
import type { Actor } from "@/lib/server/access";
import { toActionResult, type ActionResult } from "@/lib/server/action";
import { inviteUser, revokeInvitation, type InviteInput } from "@/lib/server/invitations";
import { closeOtherSessions, confirmIdentity } from "@/lib/server/own-account";
import { requireActor } from "@/lib/server/session";
import { deleteUser, resetSecondFactor, setStaffRoles, setUserBlocked } from "@/lib/server/users";

// Cada servicio comprueba la sesión, el permiso y los datos. Aquí solo se lee
// quién hace la solicitud y se actualiza la página.

async function run(path: "/admin/usuarios" | "/admin", task: (actor: Actor, requestHeaders: Headers) => Promise<unknown>) {
  return toActionResult(async () => {
    const requestHeaders = await headers();
    await task(await requireActor(requestHeaders), requestHeaders);
    // "/admin" incluye todas las páginas del panel.
    revalidatePath(path, path === "/admin" ? "layout" : undefined);
  });
}

export async function confirmIdentityAction(code: string): Promise<ActionResult> {
  return run("/admin", (actor, requestHeaders) =>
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

export async function deleteUserAction(userId: string): Promise<ActionResult> {
  // También cambia las empresas y los proyectos de clientes.
  return run("/admin", (actor) => deleteUser(actor, userId));
}

export async function resetSecondFactorAction(userId: string): Promise<ActionResult> {
  return run("/admin/usuarios", (actor) => resetSecondFactor(actor, userId));
}

export async function closeOtherSessionsAction(): Promise<ActionResult> {
  return toActionResult(async () => {
    await closeOtherSessions(await requireActor(await headers()));
    revalidatePath("/admin/cuenta");
    revalidatePath("/mi-team-energy/cuenta");
    revalidatePath("/referidos/cuenta");
  });
}
