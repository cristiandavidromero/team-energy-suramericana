import { describe, expect, it } from "vitest";

import { fileProjects } from "@/content/projects";
import { filterItems, type LibraryItem } from "@/lib/cms/library-item";
import { isSlug } from "@/lib/cms/project-data";
import {
  emptyProject,
  fromDraft,
  moveItem,
  parsePower,
  publishIssues,
  slugify,
  toDraft,
} from "@/lib/cms/project-form";

describe("editor de proyectos", () => {
  it("lee la potencia como se escribe en Colombia", () => {
    expect(parsePower("990")).toBe(990);
    expect(parsePower("6.000")).toBe(6000);
    expect(parsePower(" 5,68 ")).toBe(5.68);
    expect(parsePower("1.234.567,5")).toBe(1234567.5);
    expect(parsePower("")).toBeNull();
    // "5.68" podría ser 5,68 o 568: se pide escribirlo de nuevo.
    for (const text of ["5.68", "6,000.5", "60.00", "0", "-5", "5 kW", "1e3", "1..000"]) {
      expect(parsePower(text), text).toBeUndefined();
    }
  });

  it("no cambia la potencia de ningún proyecto al abrirlo y guardarlo", () => {
    for (const { power } of fileProjects) {
      const text = toDraft({ ...fromDraft(emptyProject)!, power }).power;
      expect(parsePower(text)).toBe(power);
    }
  });

  it("no guarda una potencia que no se entiende", () => {
    expect(fromDraft({ ...emptyProject, power: "5.68" })).toBeUndefined();
    expect(fromDraft(emptyProject)?.power).toBeNull();
  });

  it("crea direcciones válidas a partir del nombre", () => {
    expect(slugify("Río de Piedras")).toBe("rio-de-piedras");
    expect(slugify("  GD + BESS Maní (2026)  ")).toBe("gd-bess-mani-2026");
    expect(slugify("Ñañez & Cía.")).toBe("nanez-cia");
    expect(slugify("¡!")).toBe("");
    const long = slugify("palabra ".repeat(30));
    expect(isSlug(long)).toBe(true);
    for (const slug of ["../x", "a--b", "-a", "Á", "a".repeat(81), ""]) expect(isSlug(slug), slug).toBe(false);
  });

  it("dice qué falta y en qué campo", () => {
    const data = fromDraft({
      ...emptyProject,
      name: "Prueba",
      gallery: [{ assetId: "00000000-0000-4000-8000-000000000001", alt: "" }],
    })!;
    const issues = publishIssues(data);
    expect(issues.map((issue) => issue.field).sort()).toEqual(["gallery", "power", "scope", "slug"]);
    expect(issues.find((issue) => issue.field === "gallery")?.message).toMatch(/^Foto 1: /);
  });

  it("cambia el orden sin modificar la lista original", () => {
    const items = ["a", "b", "c"];
    expect(moveItem(items, 0, 1)).toEqual(["b", "a", "c"]);
    expect(moveItem(items, 2, 1)).toEqual(["a", "c", "b"]);
    expect(items).toEqual(["a", "b", "c"]);
  });

  it("busca archivos sin distinguir tildes ni mayúsculas", () => {
    const item = { name: "Maní, vista aérea", defaultAlt: "" } as LibraryItem;
    expect(filterItems([item], "MANI aerea")).toEqual([]);
    expect(filterItems([item], "VISTA AEREA")).toEqual([item]);
    expect(filterItems([item], "  ")).toEqual([item]);
  });
});
