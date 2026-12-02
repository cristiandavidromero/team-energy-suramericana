import { and, eq } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { monitoringReading } from "@/db/schema";
import { emptyValues } from "@/lib/cms/fields";
import { parseDay, parseGenerationCsv, parseKwh } from "@/lib/monitoring/csv";
import { formatEnergy, generationSummary, lastDays, monthlyTotals } from "@/lib/monitoring/series";
import { todayInBogota } from "@/lib/portal/format-day";
import { projectInfoFields } from "@/lib/portal/record-types";
import type { Actor } from "@/lib/server/access";
import { closeDb, getDb } from "@/lib/server/db";
import { getManagedProject, saveProject, setProjectVisible } from "@/lib/server/managed-projects";
import {
  createSource,
  getClientGeneration,
  getManagerGeneration,
  hasClientGeneration,
  importReadings,
  listSources,
  setSourceVisible,
} from "@/lib/server/monitoring";
import { addMember, createClientProject, createOrganization, setProjectManager } from "@/lib/server/organizations";

import { appUrl, ownerUrl } from "./database";
import { Browser, clearLimits, createUser, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });

async function asClient(connectionString: string, run: (client: pg.Client) => Promise<void>) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

let admin: Actor;
let manager: Actor;
let otherManager: Actor;

beforeAll(async () => {
  await clearLimits();
  admin = (await signedIn(["administrador"])).actor;
  manager = (await signedIn(["gestor_proyectos"])).actor;
  otherManager = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(clearLimits);
afterAll(closeDb);

let counter = 0;

/** Proyecto visible de 5 kW con una fuente. */
async function setup() {
  counter += 1;
  const { id: organizationId } = await createOrganization(admin, `Empresa de monitoreo ${counter}`);
  const { id: projectId } = await createClientProject(admin, organizationId, `Proyecto ${counter}`);
  await setProjectManager(admin, projectId, manager.userId, true);
  const user = await createUser([]);
  await addMember(admin, organizationId, { email: user.email, name: "Cliente ficticio" });
  const browser = new Browser();
  await browser.send("/sign-in/email", { email: user.email, password: user.password });
  const client = await browser.requireActor();
  const { version, name } = await getManagedProject(manager, projectId);
  await saveProject(manager, projectId, version, {
    name,
    info: { ...emptyValues(projectInfoFields), estado: "entregado", potencia: 5, unidad: "kW" },
  });
  await setProjectVisible(manager, projectId, true);
  const { id: sourceId } = await createSource(manager, projectId, { name: "Inversor ficticio", provider: "" });
  return { projectId, sourceId, client };
}

const csv = (rows: [string, string][]) => ["fecha;energia_kwh", ...rows.map((row) => row.join(";"))].join("\n");
const load = (projectId: string, sourceId: string, text: string, replace = false) =>
  importReadings(manager, projectId, sourceId, { fileName: "lecturas.csv", text, replace });

const countReadings = async (sourceId: string) =>
  (await getDb().select().from(monitoringReading).where(eq(monitoringReading.sourceId, sourceId))).length;

describe("lectura de archivos", () => {
  it("entiende los formatos de la plantilla y rechaza lo dudoso con su motivo", () => {
    expect(parseDay("2026-02-28")).toBe("2026-02-28");
    expect(parseDay("1/3/2026")).toBe("2026-03-01");
    for (const bad of ["2026-02-30", "31/04/2026", "2026/01/01", "ayer"]) expect(parseDay(bad), bad).toBeUndefined();
    expect(parseKwh("12,5")).toBe(12_500);
    expect(parseKwh("12.5")).toBe(12_500);
    for (const bad of ["1.234,5", "-3", "1e3", ""]) expect(parseKwh(bad), bad).toBeUndefined();

    const { rows, problems } = parseGenerationCsv(
      "﻿Fecha,Energía_kWh\r\n2026-01-01,10.5\r\n\r\n2026-01-02,abc\r\n2026-01-03,4\r\n2026-01-03,5\r\n",
    );
    expect(rows).toEqual([{ line: 2, day: "2026-01-01", wh: 10_500 }]);
    expect(problems.map(({ line }) => line)).toEqual([4, 5, 6]);
    expect(parseGenerationCsv("dia;kwh\n2026-01-01;3").problems[0].message).toMatch(/plantilla/);
  });

  it("un día sin lectura es «sin datos», no 0", () => {
    const readings = [
      { day: "2026-01-30", wh: 1000 },
      { day: "2026-02-01", wh: 2000 },
    ];
    expect(lastDays(readings, "2026-02-01", 3)).toEqual([
      { day: "2026-01-30", wh: 1000 },
      { day: "2026-01-31", wh: null },
      { day: "2026-02-01", wh: 2000 },
    ]);
    expect(monthlyTotals(readings)).toEqual([
      { month: "2026-02", wh: 2000, days: 1, daysInMonth: 28 },
      { month: "2026-01", wh: 1000, days: 1, daysInMonth: 31 },
    ]);
    const summary = generationSummary(readings, "2026-02-10");
    expect(summary).toMatchObject({ total: 3000, lastDay: "2026-02-01", stale: true, thisMonth: 2000 });
    expect(generationSummary(readings, "2026-03-01").thisMonth).toBeNull();
    expect(summary.window.at(-1)?.day).toBe("2026-02-09");
    expect(summary.last30.missing).toBe(28);
    expect(formatEnergy(12_500)).toBe("12,5 kWh");
    expect(formatEnergy(12_345_000)).toBe("12,35 MWh");
  });
});

describe("carga de lecturas", () => {
  it("cargar el mismo archivo otra vez, o al mismo tiempo, no duplica nada", async () => {
    const { projectId, sourceId } = await setup();
    const text = csv([
      ["2026-01-01", "20"],
      ["2026-01-02", "21,5"],
    ]);
    const results = await Promise.all([load(projectId, sourceId, text), load(projectId, sourceId, text), load(projectId, sourceId, text)]);
    expect(results.map(({ inserted }) => inserted).sort()).toEqual([0, 0, 2]);
    expect(await countReadings(sourceId)).toBe(2);
    expect(await load(projectId, sourceId, text)).toMatchObject({ inserted: 0, unchanged: 2, conflicts: 0 });
  });

  it("un valor distinto no se cambia solo: hay que pedir reemplazarlo", async () => {
    const { projectId, sourceId } = await setup();
    await load(projectId, sourceId, csv([["2026-01-01", "20"]]));
    const conflict = await load(projectId, sourceId, csv([["2026-01-01", "25"]]));
    expect(conflict).toMatchObject({ inserted: 0, conflicts: 1 });
    expect(conflict.problems[0].message).toMatch(/Reemplazar/);
    expect(await load(projectId, sourceId, csv([["2026-01-01", "25"]]), true)).toMatchObject({ replaced: 1 });
    const [reading] = await getDb()
      .select()
      .from(monitoringReading)
      .where(and(eq(monitoringReading.sourceId, sourceId), eq(monitoringReading.day, "2026-01-01")));
    expect(reading.energyWh).toBe(25_000);
  });

  it("rechaza días futuros y valores imposibles para la potencia del proyecto", async () => {
    const { projectId, sourceId } = await setup();
    const result = await load(
      projectId,
      sourceId,
      csv([
        ["2099-01-01", "10"],
        ["2026-01-01", "121"], // 5 kW × 24 h = 120 kWh
        ["2026-01-02", "120"],
      ]),
    );
    expect(result.inserted).toBe(1);
    expect(result.problems.map(({ line }) => line)).toEqual([2, 3]);
  });
});

describe("acceso a la generación", () => {
  it("el cliente solo ve fuentes visibles, y nadie más ve las de otro cliente", async () => {
    const [mine, other] = [await setup(), await setup()];
    // La gráfica llega hasta ayer: hoy todavía no termina.
    const yesterday = new Date(`${todayInBogota()}T00:00:00Z`);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    await load(other.projectId, other.sourceId, csv([[yesterday.toISOString().slice(0, 10), "10"]]));
    expect(await getClientGeneration(other.client, other.projectId)).toEqual([]);
    expect(await hasClientGeneration(other.client, other.projectId)).toBe(false);

    await expect(setSourceVisible(manager, mine.projectId, mine.sourceId, true)).rejects.toEqual(code("datos_invalidos"));
    await setSourceVisible(manager, other.projectId, other.sourceId, true);
    const [generation] = await getClientGeneration(other.client, other.projectId);
    expect(generation).toMatchObject({ name: "Inversor ficticio", total: 10_000, stale: false });
    expect(generation.window.at(-1)).toMatchObject({ wh: 10_000 });
    expect(await getManagerGeneration(manager, other.projectId)).toEqual([generation]);

    for (const attempt of [
      () => getClientGeneration(mine.client, other.projectId),
      () => importReadings(otherManager, other.projectId, other.sourceId, { fileName: "x.csv", text: csv([]), replace: false }),
      () => listSources(otherManager, other.projectId),
      () => setSourceVisible(manager, mine.projectId, other.sourceId, true),
      () => importReadings(manager, mine.projectId, other.sourceId, { fileName: "x.csv", text: csv([]), replace: false }),
    ]) {
      await expect(attempt()).rejects.toEqual(code("no_encontrado"));
    }
    for (const attempt of [
      () => importReadings(other.client, other.projectId, other.sourceId, { fileName: "x.csv", text: csv([]), replace: false }),
      () => listSources(admin, other.projectId),
    ]) {
      await expect(attempt()).rejects.toEqual(code("sin_permiso"));
    }
  });

  it("la base impide duplicar o borrar lecturas y mezclar proyectos", async () => {
    const [mine, other] = [await setup(), await setup()];
    await load(mine.projectId, mine.sourceId, csv([["2026-01-01", "10"]]));
    const [reading] = await getDb().select().from(monitoringReading).where(eq(monitoringReading.sourceId, mine.sourceId));
    await asClient(appUrl, async (client) => {
      for (const [expected, statement, values] of [
        ["23505", "insert into monitoring_reading (project_id, source_id, day, energy_wh, import_id) values ($1, $2, '2026-01-01', 1, $3)", [mine.projectId, mine.sourceId, reading.importId]],
        ["23503", "insert into monitoring_reading (project_id, source_id, day, energy_wh, import_id) values ($1, $2, '2026-01-02', 1, $3)", [other.projectId, mine.sourceId, reading.importId]],
        ["23514", "update monitoring_reading set energy_wh = -1 where source_id = $1", [mine.sourceId]],
        ["42501", "update monitoring_reading set day = '2026-02-01' where source_id = $1", [mine.sourceId]],
        ["42501", "delete from monitoring_reading where source_id = $1", [mine.sourceId]],
        ["42501", "update monitoring_source set project_id = $1 where id = $2", [other.projectId, mine.sourceId]],
        ["42501", "delete from monitoring_import", []],
      ] as const) {
        await expect(client.query(statement, [...values]), statement).rejects.toMatchObject({ code: expected });
      }
    });
    await asClient(ownerUrl, async (client) => {
      await expect(client.query("delete from monitoring_import")).rejects.toThrow(/solo permite agregar/);
    });
  });
});
