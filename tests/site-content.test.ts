import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { contentEntry, contentRevision, contentRevisionMedia } from "@/db/schema";
import { fileSingles } from "@/content/site-data";
import { getFileChapters } from "@/lib/academia";
import { completeSettings, estimate } from "@/lib/calculator";
import { getFileProducts } from "@/lib/catalog";
import { fieldTypes, type ContentData } from "@/lib/cms/definitions";
import { emptyValues } from "@/lib/cms/fields";
import { singleTypes } from "@/lib/cms/type-names";
import { formatPhone, whatsappUrl } from "@/lib/company";
import type { Actor } from "@/lib/server/access";
import {
  countPending,
  createEntry,
  getEntry,
  listEntries,
  moveEntry,
  publishEntry,
  saveDraft,
  setEntryHidden,
  submitForReview,
} from "@/lib/server/content";
import { getContentPreview } from "@/lib/server/content-preview";
import { closeDb, getDb } from "@/lib/server/db";
import { importContent } from "@/lib/server/import-content";
import { listProjectOptions } from "@/lib/server/project-admin";
import { currentProject, getChapters, getNews, getProducts, getResults, getTestimonials } from "@/lib/server/site-collections";
import { findRedirect, getSection, readPublishedEntries } from "@/lib/server/site-content";

import { signedIn } from "./helpers";

vi.mock("next/cache", () => ({ cacheLife: () => {}, cacheTag: () => {} }));

const plain = (value: unknown) => JSON.parse(JSON.stringify(value));
const code = (value: string) => expect.objectContaining({ code: value });

let actor: Actor;
let editor: Actor;
let publisher: Actor;
let client: Actor;
let fromFiles: Record<string, unknown>;

beforeAll(async () => {
  actor = (await signedIn(["editor", "publicador"])).actor;
  editor = (await signedIn(["editor"])).actor;
  publisher = (await signedIn(["publicador"])).actor;
  client = (await signedIn(["cliente"])).actor;
  fromFiles = {};
  for (const type of singleTypes) fromFiles[type] = await getSection(type);
  await importContent();
  vi.stubEnv("CMS_CONTENT", "1");
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await closeDb();
});

async function publish<K extends "noticia" | "testimonio" | "resultado">(type: K, data: ContentData[K]) {
  const { id, revisionId } = await createEntry(actor, type, data);
  await submitForReview(actor, type, id, revisionId);
  await publishEntry(actor, type, id, revisionId);
  return id;
}

describe("todo el contenido", () => {
  it("se ve igual desde los archivos y desde el CMS", async () => {
    for (const type of singleTypes) expect(await getSection(type), type).toEqual(fromFiles[type]);
    expect(plain(await getProducts())).toEqual(plain(getFileProducts()));
    expect(plain(await getChapters())).toEqual(plain(getFileChapters()));
    expect(await getResults()).toEqual([]);
  });

  it("se importa completo, sin autor y con sus archivos protegidos", async () => {
    for (const type of singleTypes) expect(await listEntries(actor, type), type).toHaveLength(1);
    const logos = await getDb()
      .select({ id: contentRevisionMedia.assetId })
      .from(contentRevisionMedia)
      .innerJoin(contentRevision, eq(contentRevision.id, contentRevisionMedia.revisionId))
      .innerJoin(contentEntry, eq(contentEntry.id, contentRevision.entryId))
      .where(and(eq(contentEntry.type, "entidades")));
    expect(logos).toHaveLength(fileSingles.entidades.lista.length);
  });

  it("al repetir la importación, no cambia lo que se editó", async () => {
    const [{ id }] = await listEntries(actor, "pagina_contacto");
    const entry = await getEntry(actor, "pagina_contacto", id);
    const { revisionId } = await saveDraft(actor, "pagina_contacto", id, entry.revisionId, {
      ...entry.data,
      titulo: "Título editado",
    });
    await submitForReview(actor, "pagina_contacto", id, revisionId);
    await publishEntry(actor, "pagina_contacto", id, revisionId);

    expect((await importContent()).imported).toEqual([]);
    expect((await getSection("pagina_contacto")).titulo).toBe("Título editado");
  });
});

describe("secciones fijas", () => {
  it("no se pueden duplicar, ocultar ni mover", async () => {
    const [{ id }] = await listEntries(actor, "empresa");
    await expect(createEntry(actor, "empresa", fileSingles.empresa)).rejects.toEqual(code("conflicto"));
    await expect(setEntryHidden(actor, "empresa", id, true)).rejects.toEqual(code("conflicto"));
    await expect(moveEntry(actor, "empresa", id, "subir")).rejects.toEqual(code("conflicto"));
    expect(await listEntries(actor, "empresa")).toHaveLength(1);
  });

  it("el editor no publica, el publicador no edita y un cliente no ve nada", async () => {
    const [{ id }] = await listEntries(editor, "calculadora");
    const entry = await getEntry(editor, "calculadora", id);
    const { revisionId } = await saveDraft(editor, "calculadora", id, entry.revisionId, { ...entry.data, tarifa: 950 });
    await submitForReview(editor, "calculadora", id, revisionId);
    expect((await countPending(editor)).get("calculadora")).toBe(1);
    await expect(publishEntry(editor, "calculadora", id, revisionId)).rejects.toEqual(code("sin_permiso"));
    await expect(saveDraft(publisher, "calculadora", id, revisionId, entry.data)).rejects.toEqual(code("sin_permiso"));
    for (const read of [
      () => countPending(client),
      () => listEntries(client, "calculadora"),
      () => getEntry(client, "calculadora", id),
      () => getContentPreview(client, "calculadora", id, revisionId),
      () => listProjectOptions(client),
    ]) {
      await expect(read()).rejects.toEqual(code("sin_permiso"));
    }

    // Hasta publicarlo, el sitio no cambia. La vista previa tampoco muestra los datos internos.
    expect((await getSection("calculadora")).tarifa).toBe(900);
    const preview = await getContentPreview(publisher, "calculadora", id, revisionId);
    expect(preview.item.data).toMatchObject({ tarifa: 950, fuente: "", fecha_fuente: "", motivo: "" });
    await publishEntry(publisher, "calculadora", id, revisionId);
    expect((await getSection("calculadora")).tarifa).toBe(950);
    expect((await countPending(editor)).get("calculadora")).toBeUndefined();
  });

  it("un identificador de otro tipo no sirve", async () => {
    const [{ id }] = await listEntries(actor, "empresa");
    await expect(getEntry(actor, "calculadora", id)).rejects.toEqual(code("no_encontrado"));
  });
});

describe("noticias, testimonios y facturas", () => {
  const authorization = { fecha: "2026-01-01", soporte: "Archivo privado FICTICIO" };

  it("la noticia más reciente va primero y los borradores no aparecen", async () => {
    const news = (slug: string, fecha: string) => ({
      ...emptyValues(fieldTypes.noticia.fields),
      titulo: `Noticia ficticia ${slug}`,
      slug,
      fecha,
      resumen: "Resumen ficticio",
      texto: "Texto ficticio",
    });
    expect(await getNews()).toEqual([]);
    await publish("noticia", news("vieja", "2026-01-01"));
    await publish("noticia", news("nueva", "2026-02-01"));
    await createEntry(actor, "noticia", news("borrador", "2026-03-01"));
    expect((await getNews()).map(({ slug }) => slug)).toEqual(["nueva", "vieja"]);
  });

  it("no se publica un testimonio sin autorización y sus datos no llegan al sitio", async () => {
    const data = { ...emptyValues(fieldTypes.testimonio.fields), texto: "Texto ficticio", nombre: "Persona ficticia" };
    const { id, revisionId } = await createEntry(editor, "testimonio", data);
    await expect(submitForReview(editor, "testimonio", id, revisionId)).rejects.toThrow(/autorización/);

    const published = await publish("testimonio", { ...data, autorizacion: authorization });
    const testimonials = await getTestimonials();
    expect(testimonials.map(({ slug }) => slug)).toEqual([published]);
    expect(JSON.stringify(testimonials)).not.toMatch(/FICTICIO|2026-01-01/);
  });

  it("calcula los porcentajes de las facturas y sigue al proyecto si cambia de dirección", async () => {
    const bill = (desde: string, hasta: string, kwh: number, valor: number) => ({ desde, hasta, kwh, valor });
    await publish("resultado", {
      ...emptyValues(fieldTypes.resultado.fields),
      titulo: "Caso ficticio",
      slug: "caso-ficticio",
      proyecto: "hotel-herblan",
      autorizacion: authorization,
      inicio_operacion: "2026-01-15",
      comparaciones: [
        { antes: bill("2025-06-01", "2025-06-30", 1000, 800_000), despues: bill("2026-06-01", "2026-06-30", 250, 400_000) },
      ],
      revisado: "2026-07-01",
    });
    let [result] = await getResults();
    expect(result).toMatchObject({ proyecto: "hotel-herblan", energy: { change: -75 }, cost: { change: -50 } });
    expect(JSON.stringify(result)).not.toContain("FICTICIO");

    const [{ id }] = (await listEntries(actor, "proyecto")).filter((entry) => entry.slug === "hotel-herblan");
    const entry = await getEntry(actor, "proyecto", id);
    const { revisionId } = await saveDraft(actor, "proyecto", id, entry.revisionId, { ...entry.data, slug: "herblan-nuevo" });
    await submitForReview(actor, "proyecto", id, revisionId);
    await publishEntry(actor, "proyecto", id, revisionId);

    [result] = await getResults();
    expect(result.proyecto).toBe("herblan-nuevo");
    expect((await currentProject("hotel-herblan"))?.slug).toBe("herblan-nuevo");
    // Las direcciones anteriores no se mezclan entre tipos.
    expect(await findRedirect(getDb(), "producto", "hotel-herblan")).toBeUndefined();

    await setEntryHidden(actor, "proyecto", id, true);
    [result] = await getResults();
    expect(result.proyecto).toBeUndefined();
  });

  it("dos tipos pueden usar la misma dirección", async () => {
    await publish("noticia", {
      ...emptyValues(fieldTypes.noticia.fields),
      titulo: "Noticia ficticia",
      slug: "eco-sun",
      fecha: "2026-01-01",
      resumen: "Resumen ficticio",
      texto: "Texto ficticio",
    });
    expect((await readPublishedEntries(getDb(), "noticia")).map(({ slug }) => slug)).toContain("eco-sun");
  });
});

describe("calculadora y contacto", () => {
  it("las fórmulas dan los mismos resultados que antes", () => {
    const settings = completeSettings(fileSingles.calculadora);
    if (!settings) throw new Error("Faltan valores");
    // Calculados con las fórmulas anteriores: 3.500.000 COP, 900 COP/kWh y 80 %.
    const month = estimate(settings, { bill: 3_500_000, tariff: 900, coverage: 80, period: "mes" });
    expect(month.monthlyKwh).toBeCloseTo(3888.889, 2);
    expect(month.kwp).toBeCloseTo(28.807, 2);
    expect(month.panels).toBe(53);
    expect(month.area).toBeCloseTo(144.033, 2);
    expect(month.savings).toBeCloseTo(2_800_000, 2);
    expect(month.co2Kg).toBeCloseTo(392, 2);
    const year = estimate(settings, { bill: 3_500_000, tariff: 900, coverage: 80, period: "ano" });
    expect(year.savings).toBeCloseTo(33_600_000, 2);
    // Una tarifa en 0 no produce resultados infinitos.
    expect(estimate(settings, { bill: 1, tariff: 0, coverage: 80, period: "mes" }).savings).toBe(0);
  });

  it("un borrador incompleto no llega a la calculadora", () => {
    expect(completeSettings(emptyValues(fieldTypes.calculadora.fields))).toBeUndefined();
  });

  it("arma los enlaces con el teléfono del CMS", () => {
    expect(formatPhone("+573001234567")).toBe("+57 300 123 4567");
    expect(whatsappUrl({ telefono: "+573001234567", mensaje_whatsapp: "Hola & más" })).toBe(
      "https://wa.me/573001234567?text=Hola%20%26%20m%C3%A1s",
    );
  });
});
