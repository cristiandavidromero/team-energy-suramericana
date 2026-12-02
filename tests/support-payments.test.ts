import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { eq } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { supportCase } from "@/db/schema";
import { emptyValues } from "@/lib/cms/fields";
import { formatPesos, parsePesos, paymentTotals } from "@/lib/portal/payments";
import { projectInfoFields } from "@/lib/portal/record-types";
import type { Role } from "@/lib/roles";
import type { Actor } from "@/lib/server/access";
import { getClientProject } from "@/lib/server/client-portal";
import { closeDb, getDb } from "@/lib/server/db";
import { createRecord, getManagedProject, saveProject, setProjectVisible, setRecordVisible } from "@/lib/server/managed-projects";
import { addMember, createClientProject, createOrganization, setMemberPayments, setProjectManager } from "@/lib/server/organizations";
import {
  addPaymentEntry,
  canClientSeePayments,
  getClientPayments,
  getPaymentLedger,
  listPaymentProjects,
  reversePaymentEntry,
  setPaymentsVisible,
} from "@/lib/server/payments";
import {
  createCase,
  getCase,
  getClientCase,
  listCases,
  listClientCases,
  replyAsClient,
  replyAsStaff,
  updateCase,
} from "@/lib/server/support";

import { appUrl, ownerUrl } from "./database";
import { Browser, clearLimits, createUser, signedIn } from "./helpers";
import { outbox } from "./outbox";

const code = (value: string) => expect.objectContaining({ code: value });
const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-privado-"));
process.env.LOCAL_PRIVATE_DIR = folder;

async function passwordOnly(roles: Role[] = []) {
  const user = await createUser(roles);
  const browser = new Browser();
  expect((await browser.send("/sign-in/email", { email: user.email, password: user.password })).status).toBe(200);
  return { ...user, actor: await browser.requireActor() };
}

async function asClient(connectionString: string, run: (client: pg.Client) => Promise<void>) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

let admin: Awaited<ReturnType<typeof signedIn>>;
let manager: Actor;
let finance: Actor;
let support: Awaited<ReturnType<typeof signedIn>>;
let otherSupport: Awaited<ReturnType<typeof signedIn>>;

beforeAll(async () => {
  await clearLimits();
  admin = await signedIn(["administrador"]);
  manager = (await signedIn(["gestor_proyectos"])).actor;
  finance = (await signedIn(["finanzas"])).actor;
  support = await signedIn(["soporte"]);
  otherSupport = await signedIn(["soporte"]);
});
beforeEach(clearLimits);
afterAll(async () => {
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

let counter = 0;

/** Empresa con un cliente y un proyecto visible. */
async function setup({ visible = true } = {}) {
  counter += 1;
  const { id: organizationId } = await createOrganization(admin.actor, `Empresa de pagos ${counter}`);
  const { id: projectId } = await createClientProject(admin.actor, organizationId, `Proyecto ${counter}`);
  await setProjectManager(admin.actor, projectId, manager.userId, true);
  const client = await passwordOnly();
  await addMember(admin.actor, organizationId, { email: client.email, name: "Cliente ficticio" });
  if (visible) {
    const { version, name } = await getManagedProject(manager, projectId);
    await saveProject(manager, projectId, version, { name, info: { ...emptyValues(projectInfoFields), estado: "en_ejecucion" } });
    await setProjectVisible(manager, projectId, true);
  }
  return { organizationId, projectId, client };
}

const entry = (changes: Partial<Parameters<typeof addPaymentEntry>[2]> = {}) => ({
  kind: "pago" as const,
  amount: 1_000_000,
  occurredOn: "2026-03-01",
  concept: "Anticipo ficticio",
  reference: "F-1",
  ...changes,
});

/* ------------------------------------------------------------------ */

describe("reglas de pagos", () => {
  it("calcula el saldo con los ajustes y las anulaciones", () => {
    expect(
      paymentTotals([
        { kind: "valor_acordado", amount: 10_000_000 },
        { kind: "ajuste", amount: -500_000 },
        { kind: "pago", amount: 4_000_000 },
        { kind: "pago", amount: 1_000_000 },
        { kind: "pago", amount: -1_000_000 },
      ]),
    ).toEqual({ agreed: 10_000_000, adjustments: -500_000, paid: 4_000_000, balance: 5_500_000 });
  });

  it("lee y escribe pesos colombianos", () => {
    expect(parsePesos("1.250.000")).toBe(1_250_000);
    expect(parsePesos("$ 1.250.000")).toBe(1_250_000);
    expect(parsePesos("-50.000")).toBe(-50_000);
    expect(parsePesos("1250000")).toBe(1_250_000);
    for (const bad of ["1,5", "12.34", "", "abc", "1.250.000,50", "1e6"]) expect(parsePesos(bad), bad).toBeUndefined();
    expect(formatPesos(1_250_000)).toBe("$ 1.250.000");
    expect(formatPesos(-50_000)).toBe("−$ 50.000");
  });
});

describe("pagos", () => {
  it("el cliente los ve solo si la empresa lo autoriza y el proyecto los muestra", async () => {
    const { organizationId, projectId, client } = await setup();
    await addPaymentEntry(finance, projectId, entry({ kind: "valor_acordado", amount: 3_000_000, concept: "Contrato ficticio" }));
    await addPaymentEntry(finance, projectId, entry());

    const sees = () => getClientPayments(client.actor, projectId);
    await expect(sees()).rejects.toEqual(code("no_encontrado"));
    await setPaymentsVisible(finance, projectId, true);
    await expect(sees()).rejects.toEqual(code("no_encontrado"));
    expect(await canClientSeePayments(client.actor, projectId)).toBe(false);

    await setMemberPayments(admin.actor, organizationId, client.id, true);
    const payments = await sees();
    expect(payments.totals).toMatchObject({ agreed: 3_000_000, paid: 1_000_000, balance: 2_000_000 });
    expect(JSON.stringify(payments)).not.toContain(finance.userId);
    expect(payments.entries[0]).not.toHaveProperty("createdBy");

    await setProjectVisible(manager, projectId, false);
    await expect(sees()).rejects.toEqual(code("no_encontrado"));
    await setProjectVisible(manager, projectId, true);
    await setMemberPayments(admin.actor, organizationId, client.id, false);
    await expect(sees()).rejects.toEqual(code("no_encontrado"));
  });

  it("nadie de otra empresa los ve, aunque tenga permiso en la suya", async () => {
    const [mine, other] = [await setup(), await setup()];
    await setMemberPayments(admin.actor, mine.organizationId, mine.client.id, true);
    await setPaymentsVisible(finance, other.projectId, true);
    await addPaymentEntry(finance, other.projectId, entry());
    await expect(getClientPayments(mine.client.actor, other.projectId)).rejects.toEqual(code("no_encontrado"));
    await expect(setMemberPayments(admin.actor, mine.organizationId, other.client.id, true)).rejects.toEqual(code("no_encontrado"));
  });

  it("solo Finanzas los registra y los consulta en el panel", async () => {
    const { projectId, client } = await setup();
    for (const actor of [manager, admin.actor, support.actor, client.actor]) {
      for (const attempt of [
        () => listPaymentProjects(actor),
        () => getPaymentLedger(actor, projectId),
        () => addPaymentEntry(actor, projectId, entry()),
        () => setPaymentsVisible(actor, projectId, true),
      ]) {
        await expect(attempt()).rejects.toEqual(code("sin_permiso"));
      }
    }
    const unconfirmed = await signedIn(["administrador"], { confirmed: false });
    await expect(setMemberPayments(unconfirmed.actor, crypto.randomUUID(), client.id, true)).rejects.toEqual(
      code("confirmar_identidad"),
    );
  });

  it("valida los valores", async () => {
    const { projectId } = await setup();
    for (const bad of [
      entry({ amount: 0 }),
      entry({ amount: -1 }),
      entry({ kind: "valor_acordado", amount: -10 }),
      entry({ amount: 1.5 }),
      entry({ concept: " " }),
      entry({ occurredOn: "2026-02-31" }),
    ]) {
      await expect(addPaymentEntry(finance, projectId, bad), JSON.stringify(bad)).rejects.toThrow();
    }
    await addPaymentEntry(finance, projectId, entry({ kind: "ajuste", amount: -200_000, concept: "Descuento ficticio" }));
  });

  it("un error se corrige con una anulación, una sola vez", async () => {
    const [mine, other] = [await setup(), await setup()];
    const { id } = await addPaymentEntry(finance, mine.projectId, entry());
    const results = await Promise.allSettled([1, 2, 3].map(() => reversePaymentEntry(finance, mine.projectId, id)));
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);

    const ledger = await getPaymentLedger(finance, mine.projectId);
    expect(ledger.totals.paid).toBe(0);
    const reversal = ledger.entries.find((item) => item.reversesId === id)!;
    expect(reversal).toMatchObject({ amount: -1_000_000, kind: "pago" });
    expect(ledger.entries.find((item) => item.id === id)).toMatchObject({ reversed: true });
    await expect(reversePaymentEntry(finance, mine.projectId, reversal.id)).rejects.toEqual(code("conflicto"));
    await expect(reversePaymentEntry(finance, other.projectId, id)).rejects.toEqual(code("no_encontrado"));
  });

  it("la base no permite cambiar ni borrar movimientos, ni anular uno de otro proyecto", async () => {
    const [mine, other] = [await setup(), await setup()];
    const { id } = await addPaymentEntry(finance, mine.projectId, entry());
    await asClient(appUrl, async (client) => {
      for (const [expected, statement, values] of [
        ["42501", "update payment_entry set amount = 1 where id = $1", [id]],
        ["42501", "delete from payment_entry where id = $1", [id]],
        [
          "23514",
          `insert into payment_entry (project_id, kind, amount, occurred_on, concept, created_by)
           values ($1, 'pago', -5, '2026-01-01', 'x', $2)`,
          [mine.projectId, finance.userId],
        ],
        [
          "23503",
          `insert into payment_entry (project_id, kind, amount, occurred_on, concept, reverses_id, created_by)
           values ($1, 'pago', -1000000, '2026-01-01', 'x', $2, $3)`,
          [other.projectId, id, finance.userId],
        ],
        ["42501", "update organization_member set organization_id = organization_id", []],
      ] as const) {
        await expect(client.query(statement, [...values]), statement).rejects.toMatchObject({ code: expected });
      }
    });
    await asClient(ownerUrl, async (client) => {
      await expect(client.query("delete from payment_entry")).rejects.toThrow(/solo permite agregar/);
    });
  });
});

describe("soporte", () => {
  const newCase = { title: "Alarma ficticia", category: "falla" as const, body: "Texto privado del cliente" };

  it("el cliente crea casos solo en sus proyectos visibles, y el equipo recibe un aviso sin el texto", async () => {
    const [mine, other, hidden] = [await setup(), await setup(), await setup({ visible: false })];
    await expect(createCase(mine.client.actor, other.projectId, newCase)).rejects.toEqual(code("no_encontrado"));
    await expect(createCase(hidden.client.actor, hidden.projectId, newCase)).rejects.toEqual(code("no_encontrado"));

    const before = outbox.length;
    const created = await createCase(mine.client.actor, mine.projectId, newCase);
    const sent = outbox.slice(before);
    expect(sent.map(({ to }) => to)).toEqual(expect.arrayContaining([support.email, otherSupport.email]));
    expect(sent.map(({ to }) => to)).not.toContain(mine.client.email);
    expect(JSON.stringify(sent)).not.toContain("Texto privado");
    expect(sent[0].action.url).toContain(`/admin/soporte/${created.id}`);
  });

  it("nadie ve los casos de otra empresa, ni cambiando la dirección", async () => {
    const [mine, other] = [await setup(), await setup()];
    const theirs = await createCase(other.client.actor, other.projectId, newCase);
    expect(await listClientCases(mine.client.actor, mine.projectId)).toEqual([]);
    for (const attempt of [
      () => listClientCases(mine.client.actor, other.projectId),
      () => getClientCase(mine.client.actor, other.projectId, theirs.id),
      () => getClientCase(mine.client.actor, mine.projectId, theirs.id),
      () => replyAsClient(mine.client.actor, mine.projectId, theirs.id, "Hola"),
      () => replyAsClient(mine.client.actor, other.projectId, theirs.id, "Hola"),
    ]) {
      await expect(attempt()).rejects.toEqual(code("no_encontrado"));
    }
  });

  it("otra persona de la misma empresa ve el caso, pero no las notas internas ni los nombres del equipo", async () => {
    const { organizationId, projectId, client } = await setup();
    const colleague = await passwordOnly();
    await addMember(admin.actor, organizationId, { email: colleague.email, name: "Colega ficticia" });
    const { id } = await createCase(client.actor, projectId, newCase);
    await replyAsStaff(support.actor, id, { body: "Nota secreta del equipo", internal: true });
    await replyAsStaff(support.actor, id, { body: "Respuesta pública", internal: false });

    const view = await getClientCase(colleague.actor, projectId, id);
    const text = JSON.stringify(view);
    expect(text).not.toContain("Nota secreta");
    expect(text).not.toContain(support.email);
    expect(view.events.map(({ author, kind }) => [author, kind])).toEqual([
      ["Persona de prueba", "mensaje"],
      ["Team Energy", "mensaje"],
    ]);
    expect(view.events[0].fromClient).toBe(true);
    expect((await getCase(support.actor, id)).events.map(({ kind }) => kind)).toEqual(["mensaje", "nota_interna", "mensaje"]);
  });

  it("solo el equipo de soporte atiende los casos", async () => {
    const { projectId, client } = await setup();
    const { id } = await createCase(client.actor, projectId, newCase);
    for (const actor of [manager, finance, admin.actor, client.actor]) {
      for (const attempt of [
        () => listCases(actor, "abiertos", "todos"),
        () => getCase(actor, id),
        () => replyAsStaff(actor, id, { body: "Hola", internal: false }),
        () => updateCase(actor, id, 1, { status: "cerrado", priority: "alta", assigneeId: "" }),
      ]) {
        await expect(attempt()).rejects.toEqual(code("sin_permiso"));
      }
    }
    expect((await listCases(support.actor, "abiertos", "sin_asignar")).map(({ id: caseId }) => caseId)).toContain(id);
  });

  it("los cambios usan la versión, quedan en el historial y avisan a quien corresponde", async () => {
    const { projectId, client } = await setup();
    const { id } = await createCase(client.actor, projectId, newCase);
    let { version } = await getCase(support.actor, id);

    await expect(
      updateCase(support.actor, id, version, { status: "en_proceso", priority: "alta", assigneeId: finance.userId }),
    ).rejects.toEqual(code("datos_invalidos"));

    let before = outbox.length;
    ({ version } = await updateCase(support.actor, id, version, {
      status: "esperando_cliente",
      priority: "alta",
      assigneeId: otherSupport.id,
    }));
    const sent = outbox.slice(before).map(({ to }) => to);
    expect(sent).toEqual(expect.arrayContaining([client.email, otherSupport.email]));
    await expect(
      updateCase(support.actor, id, version - 1, { status: "cerrado", priority: "baja", assigneeId: "" }),
    ).rejects.toEqual(code("conflicto"));

    // La respuesta del cliente lo vuelve a abrir y le avisa solo a la persona asignada.
    before = outbox.length;
    await replyAsClient(client.actor, projectId, id, "Ya revisé");
    expect(outbox.slice(before).map(({ to }) => to)).toEqual([otherSupport.email]);
    const current = await getCase(support.actor, id);
    expect(current.status).toBe("abierto");
    expect(current.events.map(({ kind }) => kind)).toEqual(["mensaje", "estado", "prioridad", "asignacion", "mensaje", "estado"]);
    // La asignación muestra el nombre, no el identificador.
    expect(current.events.find(({ kind }) => kind === "asignacion")?.value).toBe("Persona de prueba");

    await updateCase(support.actor, id, current.version, { status: "cerrado", priority: "alta", assigneeId: otherSupport.id });
    await expect(replyAsClient(client.actor, projectId, id, "Otra vez")).rejects.toEqual(code("conflicto"));
    await expect(replyAsStaff(support.actor, id, { body: "Hola", internal: false })).rejects.toEqual(code("conflicto"));
    await replyAsStaff(support.actor, id, { body: "Nota al cerrar", internal: true });
  });

  it("limita los casos de cada persona por día", async () => {
    const { projectId, client } = await setup();
    for (let i = 0; i < 10; i++) await createCase(client.actor, projectId, newCase);
    await expect(createCase(client.actor, projectId, newCase)).rejects.toEqual(code("demasiados_intentos"));
  });

  it("la base no permite cambiar el historial ni pasar un caso a otro proyecto", async () => {
    const [mine, other] = [await setup(), await setup()];
    const { id } = await createCase(mine.client.actor, mine.projectId, newCase);
    await asClient(appUrl, async (client) => {
      for (const [expected, statement, values] of [
        ["42501", "update support_case set project_id = $1 where id = $2", [other.projectId, id]],
        ["42501", "update support_case set created_by = $1 where id = $2", [support.id, id]],
        ["42501", "update support_event set body = 'x'", []],
        ["42501", "delete from support_event", []],
        ["42501", "delete from support_case where id = $1", [id]],
        [
          "23503",
          "insert into support_event (project_id, case_id, author_id, kind, body) values ($1, $2, $3, 'mensaje', 'x')",
          [other.projectId, id, support.id],
        ],
        [
          "23514",
          "insert into support_event (project_id, case_id, author_id, kind, value) values ($1, $2, $3, 'mensaje', 'x')",
          [mine.projectId, id, support.id],
        ],
      ] as const) {
        await expect(client.query(statement, [...values]), statement).rejects.toMatchObject({ code: expected });
      }
    });
    expect(await getDb().select().from(supportCase).where(eq(supportCase.id, id))).toHaveLength(1);
  });
});

describe("mantenimiento", () => {
  it("se muestra sin archivo y con las mismas reglas de visibilidad", async () => {
    const { projectId, client } = await setup();
    const { id } = await createRecord(manager, projectId, "mantenimiento", {
      data: { fecha: "2026-06-01", estado: "programado", tipo: "preventivo", descripcion: "Visita ficticia", hallazgos: "" },
      stageId: "",
    });
    expect((await getClientProject(client.actor, projectId)).records).toEqual([]);
    await setRecordVisible(manager, projectId, id, true);
    const view = await getClientProject(client.actor, projectId);
    expect(view.records).toMatchObject([{ id, kind: "mantenimiento" }]);
    expect(view.today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

