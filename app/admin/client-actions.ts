"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

import { isRecordKind, type RecordKind } from "@/lib/portal/kinds";
import type { Actor } from "@/lib/server/access";
import { toActionResult } from "@/lib/server/action";
import { ServiceError } from "@/lib/server/errors";
import {
  createRecord,
  saveProject,
  saveRecord,
  saveStages,
  setRecordArchived,
  deleteRecord,
  setRecordVisible,
} from "@/lib/server/managed-projects";
import {
  addMember,
  createClientProject,
  createProject,
  deleteClientProject,
  deleteOrganization,
  removeMember,
  renameClientProject,
  renameOrganization,
  revokeClientInvitation,
  setOrganizationSuspended,
  setMemberPayments,
  setProjectManager,
} from "@/lib/server/organizations";
import { addPaymentEntry, reversePaymentEntry, setPaymentsVisible } from "@/lib/server/payments";
import { setFileVisible } from "@/lib/server/project-files";
import { createSource, importReadings, setSourceVisible } from "@/lib/server/monitoring";
import { replyAsStaff, updateCase } from "@/lib/server/support";
import { addWorkLog, deleteWorkLog } from "@/lib/server/work-log";
import type { WorkLogInput } from "@/lib/portal/work-log";
import type { PaymentEntryInput } from "@/lib/portal/payments";
import type { CaseChange } from "@/lib/portal/support";
import { requireActor } from "@/lib/server/session";

// Cada servicio comprueba la sesión, el permiso, la asignación y los datos.
// Aquí solo se lee quién hace la solicitud y se actualizan las páginas.

async function change<T>(task: (actor: Actor) => Promise<T>) {
  return toActionResult(async () => {
    const result = await task(await requireActor(await headers()));
    revalidatePath("/admin", "layout");
    return result;
  });
}

/* ---------- Empresas (administradores) ---------- */

export async function createProjectAction(name: string) {
  return change((actor) => createProject(actor, name));
}

export async function deleteOrganizationAction(organizationId: string) {
  return change((actor) => deleteOrganization(actor, organizationId));
}

export async function deleteClientProjectAction(projectId: string) {
  return change((actor) => deleteClientProject(actor, projectId));
}

export async function renameOrganizationAction(organizationId: string, name: string) {
  return change((actor) => renameOrganization(actor, organizationId, name));
}

export async function renameClientProjectAction(projectId: string, name: string) {
  return change((actor) => renameClientProject(actor, projectId, name));
}

export async function suspendOrganizationAction(organizationId: string, suspended: boolean) {
  return change((actor) => setOrganizationSuspended(actor, organizationId, suspended));
}

export async function addMemberAction(organizationId: string, member: { email: string; name: string }) {
  return change((actor) => addMember(actor, organizationId, member));
}

export async function removeMemberAction(organizationId: string, userId: string) {
  return change((actor) => removeMember(actor, organizationId, userId));
}

export async function revokeClientInvitationAction(organizationId: string, invitationId: string) {
  return change((actor) => revokeClientInvitation(actor, organizationId, invitationId));
}

export async function createClientProjectAction(organizationId: string, name: string) {
  return change((actor) => createClientProject(actor, organizationId, name));
}

export async function setProjectManagerAction(projectId: string, userId: string, assigned: boolean) {
  return change((actor) => setProjectManager(actor, projectId, userId, assigned));
}

export async function setMemberPaymentsAction(organizationId: string, userId: string, allowed: boolean) {
  return change((actor) => setMemberPayments(actor, organizationId, userId, allowed));
}

/* ---------- Pagos (finanzas) ---------- */

export async function addPaymentAction(projectId: string, input: PaymentEntryInput) {
  return change((actor) => addPaymentEntry(actor, projectId, input));
}

export async function reversePaymentAction(projectId: string, entryId: string) {
  return change((actor) => reversePaymentEntry(actor, projectId, entryId));
}

export async function showPaymentsAction(projectId: string, visible: boolean) {
  return change((actor) => setPaymentsVisible(actor, projectId, visible));
}

/* ---------- Soporte ---------- */

export async function replyStaffAction(caseId: string, body: string, internal: boolean) {
  return change((actor) => replyAsStaff(actor, caseId, { body, internal }));
}

export async function updateCaseAction(caseId: string, version: number, input: CaseChange) {
  return change((actor) => updateCase(actor, caseId, version, input));
}

/* ---------- Monitoreo (gestores) ---------- */

export async function createSourceAction(projectId: string, input: { name: string; provider: string }) {
  return change((actor) => createSource(actor, projectId, input));
}

export async function showSourceAction(projectId: string, sourceId: string, visible: boolean) {
  return change((actor) => setSourceVisible(actor, projectId, sourceId, visible));
}

export async function importReadingsAction(
  projectId: string,
  sourceId: string,
  input: { fileName: string; text: string; replace: boolean },
) {
  return change((actor) => importReadings(actor, projectId, sourceId, input));
}

/* ---------- Proyectos asignados (gestores) ---------- */

export async function saveProjectAction(projectId: string, version: number, input: { name: string; info: unknown }) {
  return change((actor) => saveProject(actor, projectId, version, input));
}

export async function saveStagesAction(projectId: string, version: number, stages: unknown) {
  return change((actor) => saveStages(actor, projectId, version, stages));
}

type RecordInput = { data: unknown; stageId: string };

export async function createRecordAction(projectId: string, kind: RecordKind, input: RecordInput) {
  return change((actor) => {
    if (!isRecordKind(kind)) throw new ServiceError("no_encontrado", "No encontramos lo que busca.");
    return createRecord(actor, projectId, kind, input);
  });
}

export async function saveRecordAction(projectId: string, recordId: string, version: number, input: RecordInput) {
  return change((actor) => saveRecord(actor, projectId, recordId, version, input));
}

export async function showRecordAction(projectId: string, recordId: string, visible: boolean) {
  return change((actor) => setRecordVisible(actor, projectId, recordId, visible));
}

export async function deleteRecordAction(projectId: string, recordId: string) {
  return change((actor) => deleteRecord(actor, projectId, recordId));
}

export async function archiveRecordAction(projectId: string, recordId: string, archived: boolean) {
  return change((actor) => setRecordArchived(actor, projectId, recordId, archived));
}

export async function showFileAction(projectId: string, fileId: string, visible: boolean) {
  return change((actor) => setFileVisible(actor, projectId, fileId, visible));
}

/* ---------- Bitácora de obra (gestores) ---------- */

export async function addWorkLogAction(projectId: string, input: WorkLogInput) {
  return change((actor) => addWorkLog(actor, projectId, input));
}

export async function deleteWorkLogAction(projectId: string, entryId: string) {
  return change((actor) => deleteWorkLog(actor, projectId, entryId));
}
