"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import type { Actor } from "@/lib/server/access";
import { toActionResult } from "@/lib/server/action";
import { acceptTerms, registerLead, withdrawLead } from "@/lib/server/referrals";
import { requireActor } from "@/lib/server/session";
import type { LeadInput } from "@/lib/referrals/rules";

// Acciones del referidor. Cada servicio comprueba la sesión y que los datos sean suyos.

async function change<T>(task: (actor: Actor) => Promise<T>) {
  return toActionResult(async () => {
    const result = await task(await requireActor(await headers()));
    revalidatePath("/referidos/panel");
    return result;
  });
}

export async function acceptTermsAction(termsId: string) {
  return change((actor) => acceptTerms(actor, termsId));
}

export async function registerLeadAction(input: LeadInput) {
  return change((actor) => registerLead(actor, input));
}

export async function withdrawLeadAction(leadId: string) {
  return change((actor) => withdrawLead(actor, leadId));
}
