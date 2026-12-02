import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { eq } from "drizzle-orm";
import { afterAll, describe, expect, it } from "vitest";

import { authSession, authVerification, projectFile, rateCounter } from "@/db/schema";
import { closeDb, getDb } from "@/lib/server/db";
import { cleanupExpired } from "@/lib/server/maintenance";
import { createRecord } from "@/lib/server/managed-projects";
import { createClientProject, createOrganization, setProjectManager } from "@/lib/server/organizations";
import { storePrivateFile } from "@/lib/server/private-storage";

import { createUser, signedIn } from "./helpers";

const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-privado-"));
process.env.LOCAL_PRIVATE_DIR = folder;

afterAll(async () => {
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

describe("limpieza diaria", () => {
  it("borra solo lo vencido y rechaza los archivos que se quedaron en cuarentena", async () => {
    const admin = (await signedIn(["administrador"])).actor;
    const manager = (await signedIn(["gestor_proyectos"])).actor;
    const user = await createUser([]);
    const now = new Date();
    const ago = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000);

    await getDb().insert(authSession).values([
      { id: "vieja", token: crypto.randomUUID(), userId: user.id, expiresAt: ago(30) },
      { id: "reciente", token: crypto.randomUUID(), userId: user.id, expiresAt: ago(2) },
    ]);
    await getDb().insert(authVerification).values([
      { id: "vencida", identifier: "x", value: "x", expiresAt: ago(1) },
      { id: "vigente", identifier: "y", value: "y", expiresAt: ago(-1) },
    ]);
    await getDb().insert(rateCounter).values([
      { key: "vencido", count: 1, resetAt: ago(1) },
      { key: "vigente", count: 1, resetAt: ago(-1) },
    ]);

    const { id: organizationId } = await createOrganization(admin, "Empresa de la limpieza");
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto de la limpieza");
    await setProjectManager(admin, projectId, manager.userId, true);
    const { id: recordId } = await createRecord(manager, projectId, "documento", {
      data: { nombre: "Plano", categoria: "plano", descripcion: "" },
      stageId: "",
    });
    const stored = await storePrivateFile(new Uint8Array([1, 2, 3]), "application/pdf");
    const [stuck] = await getDb()
      .insert(projectFile)
      .values({
        projectId,
        recordId,
        number: 1,
        name: "a.pdf",
        contentType: "application/pdf",
        bytes: 3,
        sha256: "x",
        storage: stored.storage,
        storageKey: stored.key,
        uploadedBy: manager.userId,
        createdAt: ago(2),
      })
      .returning();

    const result = await cleanupExpired(now);
    expect(result).toMatchObject({ sessions: 1, verifications: 1, stuckFiles: 1, quarantine: 0 });
    expect(result.counters).toBeGreaterThanOrEqual(1);

    const sessions = await getDb().select({ id: authSession.id }).from(authSession).where(eq(authSession.userId, user.id));
    expect(sessions.map(({ id }) => id)).toEqual(["reciente"]);
    expect((await getDb().select().from(authVerification)).map(({ id }) => id)).toContain("vigente");
    expect((await getDb().select().from(authVerification)).map(({ id }) => id)).not.toContain("vencida");
    expect((await getDb().select().from(rateCounter)).map(({ key }) => key)).toContain("vigente");
    const [after] = await getDb().select().from(projectFile).where(eq(projectFile.id, stuck.id));
    expect(after.status).toBe("rechazado");
    expect(readdirSync(folder)).toEqual([]);

    // Se puede repetir sin efectos nuevos.
    expect(await cleanupExpired(now)).toMatchObject({ sessions: 0, verifications: 0, stuckFiles: 0 });
  });
});
