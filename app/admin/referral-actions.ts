"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import type { Actor } from "@/lib/server/access";
import { toActionResult } from "@/lib/server/action";
import { addCommissionAdjustment, advanceCommission, openCommission, type CommissionStep } from "@/lib/server/commissions";
import {
  createTerms,
  publishTerms,
  retireTerms,
  reviewApplication,
  updateLead,
  type LeadChange,
} from "@/lib/server/referrals";
import { requireActor } from "@/lib/server/session";
import type { TermsInput } from "@/lib/referrals/rules";

// Cada servicio comprueba la sesión, el permiso y los datos. Aquí solo se lee
// quién hace la solicitud y se actualizan las páginas.

async function change<T>(task: (actor: Actor) => Promise<T>) {
  return toActionResult(async () => {
    const result = await task(await requireActor(await headers()));
    revalidatePath("/admin", "layout");
    return result;
  });
}

export async function reviewApplicationAction(id: string, approved: boolean) {
  return change((actor) => reviewApplication(actor, id, approved));
}

export async function updateLeadAction(id: string, version: number, input: LeadChange) {
  return change((actor) => updateLead(actor, id, version, input));
}

export async function createTermsAction(input: TermsInput) {
  return change((actor) => createTerms(actor, input));
}

export async function publishTermsAction(id: string) {
  return change((actor) => publishTerms(actor, id));
}

export async function retireTermsAction(id: string) {
  return change((actor) => retireTerms(actor, id));
}

export async function openCommissionAction(leadId: string) {
  return change((actor) => openCommission(actor, leadId));
}

export async function advanceCommissionAction(id: string, version: number, step: CommissionStep) {
  return change((actor) => advanceCommission(actor, id, version, step));
}

export async function addAdjustmentAction(id: string, amount: number, reason: string) {
  return change((actor) => addCommissionAdjustment(actor, id, { amount, reason }));
}
