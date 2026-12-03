import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { auditEvent, clientProject, organization, projectAssignment } from "@/db/schema";
import { emptyValues } from "@/lib/cms/fields";
import { projectInfoFields } from "@/lib/portal/record-types";
import type { Actor } from "@/lib/server/access";
import { closeDb, getDb } from "@/lib/server/db";
import { saveProject } from "@/lib/server/managed-projects";
import {
  createClientProject,
  createOrganization,
  createProject,
  deleteClientProject,
  renameClientProject,
  renameOrganization,
  setProjectManager,
} from "@/lib/server/organizations";

import { clearLimits, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });
let admin: Actor;
let manager: Actor;

beforeAll(async () => {
  await clearLimits();
  admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(clearLimits);
afterAll(closeDb);

const nameOf = async (id: string) =>
  (await getDb().select({ name: organization.name }).from(organization).where(eq(organization.id, id)))[0].name;

describe("cambiar el nombre de una empresa", () => {
  it("lo cambia y deja el nombre anterior y el nuevo en la auditoría", async () => {
    const { id } = await createOrganization(admin, "Hotel con nombre mal escrito");
    await renameOrganization(admin, id, "  Hotel Villa Clara  ");
    expect(await nameOf(id)).toBe("Hotel Villa Clara");
    const [event] = await getDb()
      .select()
      .from(auditEvent)
      .where(and(eq(auditEvent.entityId, id), eq(auditEvent.action, "empresa.renombrada")));
    expect(event).toMatchObject({
      actorId: admin.userId,
      details: { anterior: "Hotel con nombre mal escrito", nuevo: "Hotel Villa Clara" },
    });
  });

  it("no deja repetir el nombre de otra empresa, aunque cambien mayúsculas o tildes", async () => {
    await createOrganization(admin, "Finca Él Porvenir");
    const { id } = await createOrganization(admin, "Finca nueva");
    await expect(renameOrganization(admin, id, "finca él porvenir")).rejects.toEqual(code("conflicto"));
    await expect(renameOrganization(admin, id, "x")).rejects.toThrow();
    // Su propio nombre con otras mayúsculas sí se puede.
    await renameOrganization(admin, id, "FINCA NUEVA");
    expect(await nameOf(id)).toBe("FINCA NUEVA");
  });

  it("solo un administrador", async () => {
    const { id } = await createOrganization(admin, "Empresa protegida");
    await expect(renameOrganization(manager, id, "Otro nombre")).rejects.toEqual(code("sin_permiso"));
    await expect(renameOrganization(admin, "no-es-un-id", "Otro nombre")).rejects.toEqual(code("no_encontrado"));
    expect(await nameOf(id)).toBe("Empresa protegida");
  });
});

describe("cambiar el nombre de un proyecto de cliente", () => {
  it("lo cambia, y el gestor que tenía los datos abiertos recibe un aviso en lugar de devolver el nombre", async () => {
    const { id: organizationId } = await createOrganization(admin, "Empresa del proyecto renombrado");
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto viejo");
    await setProjectManager(admin, projectId, manager.userId, true);
    const [before] = await getDb().select().from(clientProject).where(eq(clientProject.id, projectId));

    await renameClientProject(admin, projectId, "Sistema solar 50 kW");
    const [after] = await getDb().select().from(clientProject).where(eq(clientProject.id, projectId));
    expect(after.name).toBe("Sistema solar 50 kW");
    expect(after.version).toBe(before.version + 1);

    await expect(
      saveProject(manager, projectId, before.version, { name: "Proyecto viejo", info: emptyValues(projectInfoFields) }),
    ).rejects.toEqual(code("conflicto"));
    const [event] = await getDb()
      .select()
      .from(auditEvent)
      .where(and(eq(auditEvent.entityId, projectId), eq(auditEvent.action, "proyecto_privado.renombrado")));
    expect(event?.details).toEqual({ anterior: "Proyecto viejo", nuevo: "Sistema solar 50 kW", empresa: organizationId });
  });

  it("un gestor no lo cambia desde la ficha de la empresa", async () => {
    const { id: organizationId } = await createOrganization(admin, "Empresa del gestor");
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto del gestor");
    await expect(renameClientProject(manager, projectId, "Otro")).rejects.toEqual(code("sin_permiso"));
  });
});

describe("crear un proyecto solo con su nombre", () => {
  it("crea su cliente con el mismo nombre, visible y con el cronograma visible", async () => {
    const { organizationId, projectId } = await createProject(admin, "Sistema solar finca");
    expect(await nameOf(organizationId)).toBe("Sistema solar finca");
    const [project] = await getDb().select().from(clientProject).where(eq(clientProject.id, projectId));
    expect(project.visibleAt).not.toBeNull();
    expect(project.scheduleVisibleAt).not.toBeNull();
    // Otro proyecto con el mismo nombre tiene su propio cliente.
    const second = await createProject(admin, "sistema solar finca");
    expect(second.organizationId).not.toBe(organizationId);
    expect(await nameOf(second.organizationId)).toBe("sistema solar finca (2)");
    await expect(createProject(manager, "Otro")).rejects.toEqual(code("sin_permiso"));
  });

  it("la cuenta principal queda asignada y no se puede quitar", async () => {
    const main = await signedIn(["gestor_proyectos"]);
    process.env.PERMANENT_MANAGER_EMAIL = main.email;
    try {
      vi.resetModules();
      const organizations = await import("@/lib/server/organizations");
      const { projectId } = await organizations.createProject(admin, "Proyecto con cuenta principal");
      const assigned = await getDb().select().from(projectAssignment).where(eq(projectAssignment.projectId, projectId));
      expect(assigned.map((row) => row.userId)).toEqual([main.id]);
      await expect(organizations.setProjectManager(admin, projectId, main.id, false)).rejects.toEqual(code("conflicto"));
    } finally {
      delete process.env.PERMANENT_MANAGER_EMAIL;
      vi.resetModules();
    }
  });

  it("al cambiar el nombre del proyecto, su cliente también cambia; al eliminarlo, el cliente se borra", async () => {
    const { organizationId, projectId } = await createProject(admin, "Nombre viejo del proyecto");
    await renameClientProject(admin, projectId, "Nombre nuevo del proyecto");
    expect(await nameOf(organizationId)).toBe("Nombre nuevo del proyecto");
    await deleteClientProject(admin, projectId);
    expect(await getDb().select().from(organization).where(eq(organization.id, organizationId))).toEqual([]);
  });
});
