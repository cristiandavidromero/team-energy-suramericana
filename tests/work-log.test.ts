import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { dayRates, manHours, totals } from "@/lib/portal/work-log";
import type { Actor } from "@/lib/server/access";
import { closeDb } from "@/lib/server/db";
import { createClientProject, createOrganization, deleteClientProject, setProjectManager } from "@/lib/server/organizations";
import { addWorkLog, deleteWorkLog, listWorkLog } from "@/lib/server/work-log";

import { clearLimits, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });
let admin: Actor;
let manager: Actor;
let other: Actor;

beforeAll(async () => {
  await clearLimits();
  admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
  other = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(clearLimits);
afterAll(closeDb);

async function project() {
  const { id: organizationId } = await createOrganization(admin, `Bitácora ${crypto.randomUUID().slice(0, 6)}`);
  const { id } = await createClientProject(admin, organizationId, "Proyecto con bitácora");
  await setProjectManager(admin, id, manager.userId, true);
  return id;
}

describe("bitácora de obra", () => {
  it("calcula horas-hombre y rendimientos como la plantilla de la empresa", async () => {
    const id = await project();
    // Los dos ejemplos de la hoja «Bitácora» de la plantilla.
    await addWorkLog(manager, id, { day: "2025-09-05", activity: "Estructura y módulos", people: "4", hoursPerPerson: "8", modules: "40", kwp: "24.8" });
    await addWorkLog(manager, id, { day: "2025-09-07", activity: "Módulos", people: "6", hoursPerPerson: "8", modules: "120", kwp: "60" });
    const { entries } = await listWorkLog(manager, id);
    expect(entries.map((entry) => entry.day)).toEqual(["2025-09-07", "2025-09-05"]);
    const first = entries[1];
    expect(manHours(first)).toBe(32);
    expect(dayRates(first)).toEqual({ modulesPerHh: 1.25, kwpPerHh: 0.775, kwpPerPersonDay: 6.2 });
    expect(dayRates(entries[0])).toEqual({ modulesPerHh: 2.5, kwpPerHh: 1.25, kwpPerPersonDay: 10 });
    expect(totals(entries)).toMatchObject({ days: 2, hh: 80, modules: 160, kwp: 84.8, modulesPerHh: 2 });
  });

  it("valida los datos, y solo el gestor asignado la ve y la cambia", async () => {
    const id = await project();
    await expect(addWorkLog(manager, id, { day: "2026-01-01", activity: "Obra", people: "0", hoursPerPerson: "8" })).rejects.toThrow();
    await expect(addWorkLog(manager, id, { day: "2026-01-01", activity: "Obra", people: "3", hoursPerPerson: "30" })).rejects.toThrow();
    await expect(addWorkLog(other, id, { day: "2026-01-01", activity: "Obra", people: "3", hoursPerPerson: "8" })).rejects.toEqual(code("no_encontrado"));
    await expect(listWorkLog(other, id)).rejects.toEqual(code("no_encontrado"));

    const { id: entryId } = await addWorkLog(manager, id, { day: "2026-01-01", activity: "Obra", people: "3", hoursPerPerson: "7,5".replace(",", ".") });
    expect((await listWorkLog(manager, id)).entries[0]).toMatchObject({ hoursPerPerson: 7.5, modules: null, kwp: null });
    await expect(deleteWorkLog(other, id, entryId)).rejects.toEqual(code("no_encontrado"));
    await deleteWorkLog(manager, id, entryId);
    expect((await listWorkLog(manager, id)).entries).toEqual([]);
  });

  it("al eliminar el proyecto, también se borra su bitácora", async () => {
    const id = await project();
    await addWorkLog(manager, id, { day: "2026-01-01", activity: "Obra", people: "2", hoursPerPerson: "8" });
    await deleteClientProject(admin, id);
    await expect(listWorkLog(manager, id)).rejects.toEqual(code("no_encontrado"));
  });
});
