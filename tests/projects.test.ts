import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { fileProjects, toProject } from "@/content/projects";
import { logos } from "@/content/logos";
import { mediaImages, mediaVideos } from "@/content/media.generated";
import { contentEntry, contentRevision, mediaAsset } from "@/db/schema";
import { formatPower, formatPowerMega, isProjectKind, projectIndicators } from "@/lib/projects";
import type { Actor } from "@/lib/server/access";
import { getEntry, moveEntry, publishEntry, saveDraft, setEntryHidden, submitForReview } from "@/lib/server/content";
import { closeDb, getDb } from "@/lib/server/db";
import { importContent } from "@/lib/server/import-content";
import { getProjectPreview, getProjectReport } from "@/lib/server/project-admin";
import { getProjects, readPublishedProjects } from "@/lib/server/public-projects";
import { findRedirect } from "@/lib/server/site-content";

import { signedIn } from "./helpers";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

let actor: Actor;
let client: Actor;
beforeAll(async () => {
  actor = (await signedIn(["editor", "publicador"])).actor;
  client = (await signedIn(["cliente"])).actor;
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
      await expect(importContent()).rejects.toThrow();
    } finally {
      fileProjects.pop();
    }
    for (const table of [contentEntry, contentRevision, mediaAsset]) {
      expect((await getDb().select({ total: count() }).from(table))[0].total).toBe(0);
    }
  });

  it("pasa los 9 proyectos, en el mismo orden y sin diferencias", async () => {
    const result = await importContent();
    expect(result.imported.filter((key) => key.startsWith("proyecto/"))).toEqual(
      fileProjects.map((project) => `proyecto/${project.slug}`),
    );
    expect(result.media).toBe(
      Object.keys(mediaImages).length + Object.keys(mediaVideos).length + Object.keys(logos).length,
    );
    expect(await readPublishedProjects(getDb())).toEqual(fileProjects.map(toProject));
    expect(fileProjects).toHaveLength(9);
  });

  it("al repetirla, no duplica ni cambia lo que se editó, ocultó o cambió de dirección", async () => {
    await publishChange("hotel-herblan", { name: "Nombre editado" });
    await publishChange("hotel-villamizar", { slug: "villamizar-nuevo" });
    await setEntryHidden(actor, "proyecto", await idOf("eco-sun"), true);
    const before = await readPublishedProjects(getDb());

    const again = await importContent();
    expect(again).toMatchObject({ media: 0, imported: [] });
    expect(again.skipped).toEqual(expect.arrayContaining(fileProjects.map((p) => `proyecto/${p.slug}`)));
    expect(await readPublishedProjects(getDb())).toEqual(before);
    expect(before).toHaveLength(8);
    expect(before.map((p) => p.name)).toContain("Nombre editado");
  });
});

describe("sitio", () => {
  it("redirige la dirección anterior, pero no hacia un proyecto oculto", async () => {
    expect(await findRedirect(getDb(), "proyecto", "hotel-villamizar")).toBe("villamizar-nuevo");
    await setEntryHidden(actor, "proyecto", await idOf("villamizar-nuevo"), true);
    expect(await findRedirect(getDb(), "proyecto", "hotel-villamizar")).toBeUndefined();
    expect(await findRedirect(getDb(), "proyecto", "no-existe")).toBeUndefined();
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
    vi.stubEnv("CMS_CONTENT", "1");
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

describe("panel de proyectos", () => {
  const photo = async () =>
    (await getDb().select({ id: mediaAsset.id, url: mediaAsset.url }).from(mediaAsset).where(eq(mediaAsset.kind, "imagen")))[0];

  it("la vista previa muestra el borrador y no cambia lo publicado", async () => {
    const id = await idOf("gd1-tauramena");
    const before = await getEntry(actor, "proyecto", id);
    const { id: assetId, url } = await photo();
    const { revisionId } = await saveDraft(actor, "proyecto", id, before.revisionId, {
      ...before.data,
      power: null,
      gallery: [{ assetId, alt: "Foto del borrador" }],
      video: { source: "youtube", url: "https://", title: "", caption: "" },
    });

    const preview = await getProjectPreview(actor, id, revisionId);
    expect(preview).toMatchObject({ number: before.revisionNumber + 1, missingPower: true });
    expect(preview.project.gallery).toMatchObject([{ src: url, alt: "Foto del borrador" }]);
    // Un enlace incompleto no rompe la vista previa.
    expect(preview.project.video).toBeNull();

    const visible = (await readPublishedProjects(getDb())).find((project) => project.slug === "gd1-tauramena");
    expect(visible?.gallery).not.toEqual(preview.project.gallery);
    expect(visible?.power).toBe(990);
  });

  it("no mezcla las versiones de dos proyectos ni acepta otros identificadores", async () => {
    const [one, two] = [await idOf("gd1-tauramena"), await idOf("rio-de-piedras")];
    const { revisionId } = await getEntry(actor, "proyecto", two);
    await expect(getProjectPreview(actor, one, revisionId)).rejects.toMatchObject({ code: "no_encontrado" });
    await expect(getProjectPreview(actor, "../x", revisionId)).rejects.toMatchObject({ code: "no_encontrado" });
  });

  it("la vista previa y los indicadores exigen el permiso", async () => {
    const id = await idOf("rio-de-piedras");
    const { revisionId } = await getEntry(actor, "proyecto", id);
    await expect(getProjectPreview(client, id, revisionId)).rejects.toMatchObject({ code: "sin_permiso" });
    await expect(getProjectReport(client)).rejects.toMatchObject({ code: "sin_permiso" });
  });

  it("los indicadores no cuentan los proyectos ocultos", async () => {
    const id = await idOf("rio-de-piedras");
    const before = await getProjectReport(actor);
    await setEntryHidden(actor, "proyecto", id, true);
    const after = await getProjectReport(actor);
    await setEntryHidden(actor, "proyecto", id, false);

    expect(after.indicators.total).toBe(before.indicators.total - 1);
    expect(after.completed.map((project) => project.slug)).not.toContain("rio-de-piedras");
    expect(before.indicators.completedPower.kWp - after.indicators.completedPower.kWp).toBeCloseTo(5.68);
    expect(after.indicators.completedPower.kW).toBe(before.indicators.completedPower.kW);
    expect(await getProjectReport(actor)).toEqual(before);
  });
});
