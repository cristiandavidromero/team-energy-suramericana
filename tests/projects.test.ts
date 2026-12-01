import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { fileProjects, toProject } from "@/content/projects";
import { mediaImages, mediaVideos } from "@/content/media.generated";
import { contentEntry, contentRevision, mediaAsset } from "@/db/schema";
import { formatPower, formatPowerMega, isProjectKind, projectIndicators } from "@/lib/projects";
import type { Actor } from "@/lib/server/access";
import { getEntry, moveEntry, publishEntry, saveDraft, setEntryHidden, submitForReview } from "@/lib/server/content";
import { closeDb, getDb } from "@/lib/server/db";
import { importProjects } from "@/lib/server/import-projects";
import { findProjectRedirect, getProjects, readPublishedProjects } from "@/lib/server/public-projects";

import { signedIn } from "./helpers";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

let actor: Actor;
beforeAll(async () => {
  actor = (await signedIn(["editor", "publicador"])).actor;
});
afterAll(closeDb);

const idOf = async (slug: string) =>
  (await getDb().select({ id: contentEntry.id }).from(contentEntry).where(eq(contentEntry.slug, slug)))[0].id;

async function publishChange(slug: string, changes: Record<string, unknown>) {
  const id = await idOf(slug);
  const entry = await getEntry(actor, "proyecto", id);
  const { revisionId } = await saveDraft(actor, "proyecto", id, entry.revisionId, { ...entry.data, ...changes });
  await submitForReview(actor, "proyecto", id, revisionId);
  await publishEntry(actor, "proyecto", id, revisionId);
}

describe("importación", () => {
  it("si falla un proyecto, no guarda nada", async () => {
    fileProjects.push({ ...fileProjects[0], slug: "Dirección no válida" });
    try {
      await expect(importProjects()).rejects.toThrow();
    } finally {
      fileProjects.pop();
    }
    for (const table of [contentEntry, contentRevision, mediaAsset]) {
      expect((await getDb().select({ total: count() }).from(table))[0].total).toBe(0);
    }
  });

  it("pasa los 9 proyectos, en el mismo orden y sin diferencias", async () => {
    const result = await importProjects();
    expect(result.imported).toEqual(fileProjects.map((project) => project.slug));
    expect(result.media).toBe(Object.keys(mediaImages).length + Object.keys(mediaVideos).length);
    expect(await readPublishedProjects(getDb())).toEqual(fileProjects.map(toProject));
    expect(fileProjects).toHaveLength(9);
  });

  it("al repetirla, no duplica ni cambia lo que se editó, ocultó o cambió de dirección", async () => {
    await publishChange("hotel-herblan", { name: "Nombre editado" });
    await publishChange("hotel-villamizar", { slug: "villamizar-nuevo" });
    await setEntryHidden(actor, "proyecto", await idOf("eco-sun"), true);
    const before = await readPublishedProjects(getDb());

    expect(await importProjects()).toEqual({ media: 0, imported: [], skipped: fileProjects.map((p) => p.slug) });
    expect(await readPublishedProjects(getDb())).toEqual(before);
    expect(before).toHaveLength(8);
    expect(before.map((p) => p.name)).toContain("Nombre editado");
  });
});

describe("sitio", () => {
  it("redirige la dirección anterior, pero no hacia un proyecto oculto", async () => {
    expect(await findProjectRedirect(getDb(), "hotel-villamizar")).toBe("villamizar-nuevo");
    await setEntryHidden(actor, "proyecto", await idOf("villamizar-nuevo"), true);
    expect(await findProjectRedirect(getDb(), "hotel-villamizar")).toBeUndefined();
    expect(await findProjectRedirect(getDb(), "no-existe")).toBeUndefined();
  });

  it("muestra el orden del CMS y no los borradores", async () => {
    const id = await idOf("gd1-tauramena");
    const entry = await getEntry(actor, "proyecto", id);
    await saveDraft(actor, "proyecto", id, entry.revisionId, { ...entry.data, name: "Sin publicar" });
    await moveEntry(actor, "proyecto", id, "subir");

    const visible = await readPublishedProjects(getDb());
    const position = (slug: string) => visible.findIndex((project) => project.slug === slug);
    expect(visible.map((p) => p.name)).not.toContain("Sin publicar");
    expect(position("gd1-tauramena")).toBeLessThan(position("colegio-politecnico"));
  });

  it("usa una sola fuente y nunca vuelve a los archivos si la base falla", async () => {
    expect(await getProjects()).toEqual(fileProjects.map(toProject));
    vi.stubEnv("CMS_PROJECTS", "1");
    vi.stubEnv("DATABASE_URL", "postgresql://nadie:x@127.0.0.1:1/no_existe");
    await closeDb();
    try {
      await expect(getProjects()).rejects.toThrow();
    } finally {
      vi.unstubAllEnvs();
      await closeDb();
    }
  });
});

describe("indicadores y potencia", () => {
  it("no suma kW con kWp ni incluye proyectos sin terminar", () => {
    expect(
      projectIndicators([
        { status: "culminado", power: 0.1, powerUnit: "kW" },
        { status: "culminado", power: 0.2, powerUnit: "kW" },
        { status: "culminado", power: 5.68, powerUnit: "kWp" },
        { status: "en-desarrollo", power: 6000, powerUnit: "kW" },
        { status: "en-tramites", power: 50, powerUnit: "kWp" },
      ]),
    ).toEqual({
      total: 5,
      byStatus: { culminado: 3, "en-tramites": 1, "en-desarrollo": 1 },
      completedPower: { kW: 0.3, kWp: 5.68 },
    });
    expect(projectIndicators([])).toMatchObject({ total: 0, completedPower: { kW: 0, kWp: 0 } });
  });

  it("muestra la unidad correcta", () => {
    expect(formatPower({ power: 5.68, powerUnit: "kWp" })).toEqual({ value: "5,68", unit: "kWp" });
    expect(formatPowerMega({ power: 6000, powerUnit: "kW" })).toBe("6 MW");
    expect(formatPowerMega({ power: 6000, powerUnit: "kWp" })).toBe("6 MWp");
    expect(formatPowerMega({ power: 990, powerUnit: "kW" })).toBeNull();
    // Valores que existen en todos los objetos de JavaScript.
    expect(isProjectKind("toString")).toBe(false);
  });
});
