import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  auditEvent,
  authAccount,
  authSession,
  authUser,
  clientProject,
  organization,
  organizationMember,
  paymentEntry,
  projectAssignment,
  projectFile,
  projectFileAccess,
  projectRecord,
  projectStage,
  supportCase,
  supportEvent,
  userRole,
} from "@/db/schema";
import { loadAccess, type Actor } from "@/lib/server/access";
import { closeDb, getDb } from "@/lib/server/db";
import {
  addMember,
  createClientProject,
  createOrganization,
  deleteClientProject,
  deleteOrganization,
  setProjectManager,
} from "@/lib/server/organizations";
import { deleteUser, listUsers } from "@/lib/server/users";

import { Browser, clearLimits, createUser, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });
const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-borrar-"));
process.env.LOCAL_PRIVATE_DIR = folder;

let admin: Actor;
let manager: Actor;

beforeAll(async () => {
  await clearLimits();
  admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(clearLimits);
afterAll(async () => {
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

/** Cliente con contraseña y sesión abierta. */
async function client() {
  const user = await createUser([]);
  const browser = new Browser();
  return { ...user, browser };
}

async function signIn(user: { email: string; password: string; browser: Browser }) {
  expect((await user.browser.send("/sign-in/email", { email: user.email, password: user.password })).status).toBe(200);
  return user.browser.requireActor();
}

/** Proyecto con etapas, un documento descargado y un caso de soporte. */
async function fullProject(organizationId: string, by: string) {
  const { id } = await createClientProject(admin, organizationId, "Proyecto para borrar");
  await setProjectManager(admin, id, manager.userId, true);
  const db = getDb();
  const [record] = await db
    .insert(projectRecord)
    .values({ projectId: id, kind: "documento", schemaVersion: 1, data: {} })
    .returning();
  const key = crypto.randomUUID();
  writeFileSync(path.join(folder, key), "contenido");
  const [file] = await db
    .insert(projectFile)
    .values({
      projectId: id,
      recordId: record.id,
      number: 1,
      name: "contrato.pdf",
      contentType: "application/pdf",
      bytes: 9,
      sha256: "0".repeat(64),
      storage: "local",
      storageKey: key,
      status: "disponible",
      uploadedBy: manager.userId,
    })
    .returning();
  await db.insert(projectFileAccess).values({ projectId: id, fileId: file.id, userId: by });
  const [ticket] = await db
    .insert(supportCase)
    .values({ projectId: id, createdBy: by, title: "Consulta", category: "consulta" })
    .returning();
  await db.insert(supportEvent).values({ projectId: id, caseId: ticket.id, authorId: by, kind: "mensaje", body: "Hola" });
  return { id, key };
}

describe("eliminar proyectos de clientes", () => {
  it("borra el proyecto con todo lo suyo, también el archivo guardado, y lo deja en la auditoría", async () => {
    const { id: organizationId } = await createOrganization(admin, "Empresa con proyecto para borrar");
    const { id, key } = await fullProject(organizationId, admin.userId);
    expect(existsSync(path.join(folder, key))).toBe(true);

    await deleteClientProject(admin, id);
    const db = getDb();
    for (const table of [projectStage, projectRecord, projectFile, projectFileAccess, supportCase, supportEvent, projectAssignment]) {
      expect(await db.select().from(table).where(eq(table.projectId, id))).toEqual([]);
    }
    expect(await db.select().from(clientProject).where(eq(clientProject.id, id))).toEqual([]);
    expect(existsSync(path.join(folder, key))).toBe(false);
    const [event] = await db
      .select()
      .from(auditEvent)
      .where(and(eq(auditEvent.entityId, id), eq(auditEvent.action, "proyecto_privado.eliminado")));
    expect(event).toMatchObject({
      actorId: admin.userId,
      details: { nombre: "Proyecto para borrar", empresa: organizationId, archivos: 1 },
    });
  });

  it("no borra un proyecto con pagos", async () => {
    const { id: organizationId } = await createOrganization(admin, "Empresa con pagos");
    const { id } = await createClientProject(admin, organizationId, "Proyecto con pagos");
    await getDb()
      .insert(paymentEntry)
      .values({ projectId: id, kind: "pago", amount: 1000, occurredOn: "2026-12-01", concept: "Anticipo", createdBy: admin.userId });
    await expect(deleteClientProject(admin, id)).rejects.toEqual(code("conflicto"));
    expect(await getDb().select().from(clientProject).where(eq(clientProject.id, id))).toHaveLength(1);
  });

  it("solo un administrador, sin pedir otra vez el código", async () => {
    const { id: organizationId } = await createOrganization(admin, "Empresa protegida para borrar");
    const { id } = await createClientProject(admin, organizationId, "Proyecto protegido");
    const unconfirmed = (await signedIn(["administrador"], { confirmed: false })).actor;
    await expect(deleteClientProject(manager, id)).rejects.toEqual(code("sin_permiso"));
    await expect(deleteClientProject(admin, "no-es-un-id")).rejects.toEqual(code("no_encontrado"));
    expect(await getDb().select().from(clientProject).where(eq(clientProject.id, id))).toHaveLength(1);
    await deleteClientProject(unconfirmed, id);
    expect(await getDb().select().from(clientProject).where(eq(clientProject.id, id))).toEqual([]);
  });
});

describe("eliminar empresas", () => {
  it("pide eliminar antes sus proyectos; al eliminar el último, la empresa se borra y sus clientes se eliminan", async () => {
    const { id } = await createOrganization(admin, "Empresa para borrar");
    const person = await client();
    await addMember(admin, id, { email: person.email, name: "Cliente" });
    const { id: projectId } = await createClientProject(admin, id, "Su proyecto");

    await expect(deleteOrganization(admin, id)).rejects.toEqual(code("conflicto"));
    await deleteClientProject(admin, projectId);

    const db = getDb();
    expect(await db.select().from(organization).where(eq(organization.id, id))).toEqual([]);
    expect(await db.select().from(organizationMember).where(eq(organizationMember.organizationId, id))).toEqual([]);
    // Sin proyectos ni otros roles, su cuenta se elimina.
    const [account] = await db.select().from(authUser).where(eq(authUser.id, person.id));
    expect(account.deletedAt).not.toBeNull();
  });

  it("un gestor no puede", async () => {
    const { id } = await createOrganization(admin, "Empresa que no borra el gestor");
    await expect(deleteOrganization(manager, id)).rejects.toEqual(code("sin_permiso"));
  });
});

describe("eliminar cuentas", () => {
  it("quita el acceso, los roles, las empresas y el correo, y deja el nombre en la auditoría", async () => {
    const { id: organizationId } = await createOrganization(admin, "Empresa de la cuenta eliminada");
    const person = await client();
    await addMember(admin, organizationId, { email: person.email, name: "Cliente" });
    const actor = await signIn(person);
    expect(await loadAccess(getDb(), actor)).toBeDefined();

    await deleteUser(admin, person.id);

    const db = getDb();
    expect(await loadAccess(db, actor)).toBeUndefined();
    expect(await db.select().from(authSession).where(eq(authSession.userId, person.id))).toEqual([]);
    expect(await db.select().from(authAccount).where(eq(authAccount.userId, person.id))).toEqual([]);
    expect(await db.select().from(userRole).where(eq(userRole.userId, person.id))).toEqual([]);
    expect(await db.select().from(organizationMember).where(eq(organizationMember.userId, person.id))).toEqual([]);
    const [row] = await db.select().from(authUser).where(eq(authUser.id, person.id));
    expect(row.email).not.toBe(person.email);
    expect(row.deletedAt).not.toBeNull();
    expect((await listUsers(admin)).map((user) => user.id)).not.toContain(person.id);
    // Ya no puede ingresar, y su correo queda libre para invitarlo de nuevo.
    expect((await new Browser().send("/sign-in/email", { email: person.email, password: person.password })).status).toBe(401);
    expect(await addMember(admin, organizationId, { email: person.email, name: "Cliente" })).toEqual({ invited: true });

    const [event] = await db
      .select()
      .from(auditEvent)
      .where(and(eq(auditEvent.entityId, person.id), eq(auditEvent.action, "usuario.eliminado")));
    expect(event).toMatchObject({ actorId: admin.userId, details: { nombre: "Persona de prueba", roles: ["cliente"] } });
  });

  it("también quita a un gestor de sus proyectos", async () => {
    const other = await signedIn(["gestor_proyectos"]);
    const { id: organizationId } = await createOrganization(admin, "Empresa del gestor eliminado");
    const { id } = await createClientProject(admin, organizationId, "Proyecto del gestor eliminado");
    await setProjectManager(admin, id, other.id, true);
    await deleteUser(admin, other.id);
    expect(await getDb().select().from(projectAssignment).where(eq(projectAssignment.projectId, id))).toEqual([]);
  });

  it("nunca la propia cuenta ni una ya eliminada, y solo un administrador", async () => {
    const person = await client();
    const unconfirmed = (await signedIn(["administrador"], { confirmed: false })).actor;
    await expect(deleteUser(admin, admin.userId)).rejects.toEqual(code("sin_permiso"));
    await expect(deleteUser(manager, person.id)).rejects.toEqual(code("sin_permiso"));
    // En Usuarios no se pide confirmar la identidad otra vez.
    await deleteUser(unconfirmed, person.id);
    await expect(deleteUser(admin, person.id)).rejects.toEqual(code("no_encontrado"));
  });
});

describe("crear usuario con el correo de un cliente", () => {
  it("no deja convertir a un cliente en usuario del equipo, ni reemplazar su invitación pendiente", async () => {
    const { inviteUser } = await import("@/lib/server/invitations");
    const { invitation } = await import("@/db/schema");
    const { id: organizationId } = await createOrganization(admin, "Empresa del cliente que no es equipo");
    const person = await client();
    await addMember(admin, organizationId, { email: person.email, name: "Cliente" });
    await expect(inviteUser(admin, { email: person.email, name: "Cliente", roles: ["editor"] })).rejects.toEqual(
      code("conflicto"),
    );

    const pendingEmail = `pendiente-${crypto.randomUUID().slice(0, 8)}@example.com`;
    await addMember(admin, organizationId, { email: pendingEmail, name: "Cliente invitado" });
    await expect(inviteUser(admin, { email: pendingEmail, name: "Cliente invitado", roles: ["editor"] })).rejects.toEqual(
      code("conflicto"),
    );
    // La invitación del cliente sigue vigente.
    const [stillPending] = await getDb().select().from(invitation).where(eq(invitation.email, pendingEmail));
    expect(stillPending).toMatchObject({ revokedAt: null, roles: ["cliente"] });
  });
});

describe("cuentas sin roles", () => {
  it("al quitarle a un cliente su único proyecto, su cuenta se elimina; si tiene otro, solo pierde ese", async () => {
    const { removeMember } = await import("@/lib/server/organizations");
    const one = await createOrganization(admin, "Primer proyecto del cliente");
    const two = await createOrganization(admin, "Segundo proyecto del cliente");
    const person = await client();
    await addMember(admin, one.id, { email: person.email, name: "Cliente" });
    await addMember(admin, two.id, { email: person.email, name: "Cliente" });

    await removeMember(admin, one.id, person.id);
    const [kept] = await getDb().select().from(authUser).where(eq(authUser.id, person.id));
    expect(kept.deletedAt).toBeNull();

    await removeMember(admin, two.id, person.id);
    const [gone] = await getDb().select().from(authUser).where(eq(authUser.id, person.id));
    expect(gone.deletedAt).not.toBeNull();
    expect(gone.email).not.toBe(person.email);
  });

  it("al eliminar el proyecto, sus clientes sin otros roles se eliminan; la cuenta del equipo queda", async () => {
    const { id: organizationId } = await createOrganization(admin, "Proyecto con clientes para borrar");
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto con clientes");
    const person = await client();
    const staff = await signedIn(["editor"]);
    await addMember(admin, organizationId, { email: person.email, name: "Cliente" });
    await addMember(admin, organizationId, { email: staff.email, name: "Editor y cliente" });
    await deleteClientProject(admin, projectId);
    const rows = await getDb().select().from(authUser).where(eq(authUser.id, person.id));
    expect(rows[0].deletedAt).not.toBeNull();
    const [editor] = await getDb().select().from(authUser).where(eq(authUser.id, staff.id));
    expect(editor.deletedAt).toBeNull();
    expect(await getDb().select().from(userRole).where(eq(userRole.userId, staff.id))).toEqual([
      expect.objectContaining({ role: "editor" }),
    ]);
  });

  it("no deja quitarle todos los roles a una persona del equipo", async () => {
    const { setStaffRoles } = await import("@/lib/server/users");
    const staff = await signedIn(["editor"]);
    await expect(setStaffRoles(admin, staff.id, [])).rejects.toEqual(code("datos_invalidos"));
  });
});
