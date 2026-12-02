import { randomInt } from "node:crypto";

import { eq } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { referralLead } from "@/db/schema";
import { computeCommission, normalizeDocument, normalizePhone } from "@/lib/referrals/rules";
import type { Role } from "@/lib/roles";
import { loadAccess, type Actor } from "@/lib/server/access";
import { addCommissionAdjustment, advanceCommission, getCommission, listCommissions, openCommission } from "@/lib/server/commissions";
import { closeDb, getDb } from "@/lib/server/db";
import { acceptInvitation } from "@/lib/server/invitations";
import {
  acceptTerms,
  createTerms,
  getLead,
  getProgram,
  getReferrerHome,
  isOpen,
  listApplications,
  listLeads,
  listTerms,
  publishTerms,
  registerLead,
  retireTerms,
  reviewApplication,
  submitApplication,
  updateLead,
  withdrawLead,
} from "@/lib/server/referrals";
import { homeFor } from "@/lib/server/session";

import { appUrl, ownerUrl } from "./database";
import { Browser, clearLimits, createUser, lastToken, randomEmail, randomPassword, signedIn } from "./helpers";
import { outbox } from "./outbox";

const code = (value: string) => expect.objectContaining({ code: value });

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

const termsInput = (title = "Condiciones ficticias") => ({
  example: true,
  title,
  commercialRate: 200,
  managedRate: 400,
  base: "Base ficticia para las pruebas automáticas.",
  causation: "Causación ficticia para las pruebas automáticas.",
  payment: "Pago ficticio para las pruebas automáticas.",
  participation: "Participación ficticia para las pruebas automáticas.",
  protectionDays: 180,
  body: "Texto ficticio de las condiciones.",
});

let admin: Awaited<ReturnType<typeof signedIn>>;
let commercial: Actor;
let finance: [Actor, Actor, Actor];
let termsId: string;

beforeAll(async () => {
  await clearLimits();
  admin = await signedIn(["administrador"]);
  commercial = (await signedIn(["comercial"])).actor;
  finance = [
    (await signedIn(["finanzas"])).actor,
    (await signedIn(["finanzas"])).actor,
    (await signedIn(["finanzas"])).actor,
  ];
  termsId = (await createTerms(admin.actor, termsInput())).id;
  await publishTerms(admin.actor, termsId);
});
beforeEach(clearLimits);
afterAll(closeDb);

const newDocument = () => String(randomInt(100_000_000, 999_999_999));

/** Referidor que ya aceptó las condiciones vigentes. */
async function referrerReady() {
  const person = await passwordOnly(["referidor"]);
  const program = await getProgram();
  await acceptTerms(person.actor, program!.id);
  return person;
}

const lead = (document = newDocument()) => ({
  name: "Finca ficticia",
  document,
  contactName: "Contacto ficticio",
  phone: `3${randomInt(100_000_000, 999_999_999)}`,
  email: "",
  city: "Yopal",
  notes: "",
  authorized: true as const,
  notPublic: true as const,
});

/** Prospecto aceptado y ganado. */
async function wonLead() {
  const person = await referrerReady();
  const { id } = await registerLead(person.actor, lead());
  let { version } = await getLead(commercial, id);
  for (const status of ["en_revision", "aceptado", "en_gestion", "propuesta", "ganado"] as const) {
    await updateLead(commercial, id, version, {
      status,
      note: "",
      modality: status === "aceptado" ? "comercial" : "",
      modalityReason: status === "aceptado" ? "Criterio ficticio de las pruebas." : "",
    });
    version += 1;
  }
  return { person, id };
}

/* ------------------------------------------------------------------ */

describe("reglas", () => {
  it("redondea con una sola regla y unifica los formatos", () => {
    expect(computeCommission(1_234_567, 200)).toBe(24_691);
    expect(computeCommission(125, 200)).toBe(3);
    expect(computeCommission(124, 200)).toBe(2);
    expect(computeCommission(10_000_000_000_000, 400)).toBe(400_000_000_000);
    expect(normalizeDocument("900.123.456-7")).toBe("9001234567");
    expect(normalizePhone("+57 310 123 4567")).toBe("3101234567");
  });

  it("una versión ficticia nunca abre el programa en producción, y una real necesita la autorización", () => {
    const env = process.env as Record<string, string | undefined>;
    const previous = { node: env.NODE_ENV, flag: env.REFERRALS_ENABLED };
    try {
      expect(isOpen(undefined)).toBe(false);
      expect(isOpen({ example: true })).toBe(true);
      env.NODE_ENV = "production";
      expect(isOpen({ example: true })).toBe(false);
      expect(isOpen({ example: false })).toBe(false);
      env.REFERRALS_ENABLED = "1";
      expect(isOpen({ example: false })).toBe(true);
    } finally {
      env.NODE_ENV = previous.node;
      env.REFERRALS_ENABLED = previous.flag;
    }
  });
});

describe("solicitudes", () => {
  it("la solicitud se aprueba con la identidad confirmada y la persona entra como referidora", async () => {
    const email = randomEmail();
    const application = { name: "Persona ficticia", email, phone: "310 000 0000", city: "Yopal", message: "", consent: true };
    await submitApplication(application);
    await submitApplication(application); // La segunda no revela nada ni duplica.
    const pending = (await listApplications(commercial)).filter((item) => item.email === email);
    expect(pending).toHaveLength(1);

    const unconfirmed = await signedIn(["comercial"], { confirmed: false });
    await expect(reviewApplication(unconfirmed.actor, pending[0].id, true)).rejects.toEqual(code("confirmar_identidad"));
    for (const actor of [finance[0], admin.actor]) {
      await expect(listApplications(actor)).rejects.toEqual(code("sin_permiso"));
    }

    expect(await reviewApplication(commercial, pending[0].id, true)).toEqual({ invited: true });
    await expect(reviewApplication(commercial, pending[0].id, false)).rejects.toEqual(code("no_encontrado"));
    expect(outbox.at(-1)?.to).toBe(email);

    const password = randomPassword();
    await acceptInvitation({ token: lastToken(), name: "Persona ficticia", password });
    const browser = new Browser();
    await browser.send("/sign-in/email", { email, password });
    const access = await loadAccess(getDb(), await browser.requireActor());
    expect(access).toMatchObject({ roles: ["referidor"], referrals: true, portal: false, strong: false });
    expect(homeFor(access!)).toBe("/referidos/panel");
  });

  it("una persona del equipo no puede ser referidora", async () => {
    const staff = await createUser(["editor"]);
    await submitApplication({ name: "Del equipo", email: staff.email, phone: "3100000000", city: "Yopal", message: "", consent: true });
    const [application] = (await listApplications(commercial)).filter((item) => item.email === staff.email);
    await expect(reviewApplication(commercial, application.id, true)).rejects.toEqual(code("conflicto"));
  });
});

describe("prospectos", () => {
  it("hay que aceptar las condiciones vigentes antes de recomendar", async () => {
    const person = await passwordOnly(["referidor"]);
    await expect(registerLead(person.actor, lead())).rejects.toEqual(code("conflicto"));
    await expect(acceptTerms(person.actor, crypto.randomUUID())).rejects.toEqual(code("conflicto"));
    await acceptTerms(person.actor, termsId);
    const home = await getReferrerHome(person.actor);
    expect(home.code).toMatch(/^TE-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(home.acceptedCurrent).toBe(true);
  });

  it("dos registros simultáneos del mismo prospecto no crean dos activos", async () => {
    const [one, two, three] = [await referrerReady(), await referrerReady(), await referrerReady()];
    const document = newDocument();
    const formats = [document, `${document.slice(0, 3)}.${document.slice(3, 6)}.${document.slice(6)}`, ` ${document} `];
    const created = await Promise.all([one, two, three].map((person, i) => registerLead(person.actor, lead(formats[i]))));

    const rows = await getDb().select().from(referralLead).where(eq(referralLead.document, document));
    expect(rows).toHaveLength(3);
    const originals = rows.filter((row) => row.duplicateOf === null);
    expect(originals).toHaveLength(1);
    expect(originals[0].status).toBe("recibido");
    expect(rows.filter((row) => row.duplicateOf === originals[0].id).every((row) => row.status === "en_revision")).toBe(true);

    // El referidor del duplicado solo ve "En revisión", sin datos del otro.
    const loser = [one, two, three][created.findIndex(({ id }) => id !== originals[0].id)];
    const home = await getReferrerHome(loser.actor);
    expect(home.leads.map(({ status }) => status)).toEqual(["en_revision"]);
    expect(JSON.stringify(home)).not.toContain(originals[0].id);
  });

  it("cada referidor ve y retira solo lo suyo", async () => {
    const [mine, other] = [await referrerReady(), await referrerReady()];
    const { id } = await registerLead(other.actor, lead());
    expect((await getReferrerHome(mine.actor)).leads).toEqual([]);
    await expect(withdrawLead(mine.actor, id)).rejects.toEqual(code("no_encontrado"));
    for (const attempt of [() => getLead(mine.actor, id), () => listLeads(mine.actor, "activos")]) {
      await expect(attempt()).rejects.toEqual(code("sin_permiso"));
    }
    await withdrawLead(other.actor, id);
    expect((await getReferrerHome(other.actor)).leads).toMatchObject([{ id, status: "retirado" }]);
  });

  it("el equipo sigue el orden de los estados y fija la modalidad y la versión al aceptar", async () => {
    const person = await referrerReady();
    const { id } = await registerLead(person.actor, lead());
    let { version } = await getLead(commercial, id);
    const change = (status: "aceptado" | "en_revision" | "ganado", modality: "" | "comercial" = "", modalityReason = "") =>
      updateLead(commercial, id, version, { status, note: "", modality, modalityReason });

    await expect(change("ganado")).rejects.toEqual(code("datos_invalidos"));
    await change("en_revision");
    version += 1;
    await expect(change("aceptado")).rejects.toEqual(code("datos_invalidos"));
    await expect(updateLead(commercial, id, version - 1, { status: "aceptado", note: "", modality: "comercial", modalityReason: "Criterio ficticio." })).rejects.toEqual(code("conflicto"));
    await change("aceptado", "comercial", "Criterio ficticio de las pruebas.");

    // Una versión nueva no cambia la de este prospecto.
    const next = await createTerms(admin.actor, termsInput("Condiciones ficticias 2"));
    await publishTerms(admin.actor, next.id);
    try {
      const accepted = await getLead(commercial, id);
      expect(accepted.appliedTermsId).toBe(termsId);
      expect(accepted.modality).toBe("comercial");
      // Los referidores deben aceptar la versión nueva.
      await expect(registerLead(person.actor, lead())).rejects.toEqual(code("conflicto"));
    } finally {
      // Las demás pruebas usan la primera versión.
      termsId = next.id;
    }
  });

  it("un duplicado no se acepta mientras el otro siga activo", async () => {
    const [one, two] = [await referrerReady(), await referrerReady()];
    const document = newDocument();
    await registerLead(one.actor, lead(document));
    const duplicate = await registerLead(two.actor, lead(document));
    const view = await getLead(commercial, duplicate.id);
    expect(view.matches[0].reasons).toContain("misma identificación");
    await expect(
      updateLead(commercial, duplicate.id, view.version, { status: "aceptado", note: "", modality: "gestionado", modalityReason: "Criterio ficticio." }),
    ).rejects.toEqual(code("conflicto"));
  });
});

describe("comisiones", () => {
  it("tres personas distintas la solicitan, la aprueban y registran el pago", async () => {
    const { person, id: leadId } = await wonLead();
    expect((await listCommissions(finance[0])).pending.map(({ id }) => id)).toContain(leadId);
    const { id } = await openCommission(finance[0], leadId);
    await expect(openCommission(finance[1], leadId)).rejects.toEqual(code("conflicto"));

    let { version } = await getCommission(finance[0], id);
    const step = async (actor: Actor, input: Parameters<typeof advanceCommission>[3]) => {
      ({ version } = await advanceCommission(actor, id, version, input));
    };
    await step(finance[0], { step: "causar", note: "Se cumplió la condición ficticia." });
    await step(finance[0], { step: "solicitar", baseAmount: 50_000_000, note: "Base ficticia." });
    expect((await getReferrerHome(person.actor)).leads[0].commission).toBeUndefined();

    await expect(advanceCommission(finance[0], id, version, { step: "aprobar", note: "" })).rejects.toEqual(code("sin_permiso"));
    await step(finance[1], { step: "aprobar", note: "" });
    for (const actor of [finance[0], finance[1]]) {
      await expect(
        advanceCommission(actor, id, version, { step: "pagar", date: "2026-03-01", reference: "CE-1", note: "" }),
      ).rejects.toEqual(code("sin_permiso"));
    }
    expect((await getReferrerHome(person.actor)).leads[0].commission).toEqual({ status: "aprobada", amount: 1_000_000 });
    await step(finance[2], { step: "pagar", date: "2026-03-01", reference: "CE-1", note: "" });

    const paid = await getCommission(finance[0], id);
    expect(paid).toMatchObject({ status: "pagada", amount: 1_000_000, rate: 200, termsId: expect.any(String) });
    expect(new Set([paid.requestedBy, paid.approvedBy, paid.paidBy, paid.referrerId]).size).toBe(4);
    await addCommissionAdjustment(finance[0], id, { amount: -100_000, reason: "Devolución ficticia." });
    expect((await getCommission(finance[0], id)).total).toBe(900_000);
  });

  it("la base exige las tres personas, aunque falle el código", async () => {
    const { id: leadId } = await wonLead();
    const { id } = await openCommission(finance[0], leadId);
    await asClient(appUrl, async (client) => {
      const run = (statement: string, values: unknown[]) => client.query(statement, values);
      await expect(
        run(
          "update referral_commission set status = 'aprobada', base_amount = 1, amount = 1, requested_by = $1, approved_by = $1 where id = $2",
          [finance[0].userId, id],
        ),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(
        run("update referral_commission set requested_by = referrer_id where id = $1", [id]),
      ).rejects.toMatchObject({ code: "23514" });
      await expect(run("update referral_commission set status = 'pagada' where id = $1", [id])).rejects.toMatchObject({
        code: "23514",
      });
      await expect(run("update referral_commission set rate = 5000 where id = $1", [id])).rejects.toMatchObject({ code: "42501" });
      await expect(run("update referral_lead set document = '123456' where id = $1", [leadId])).rejects.toMatchObject({ code: "42501" });
      await expect(run("update referral_lead set referrer_id = 'otro' where id = $1", [leadId])).rejects.toMatchObject({ code: "42501" });
      for (const table of ["referral_lead_event", "referral_commission_event", "referral_acceptance", "referral_commission_adjustment"]) {
        await expect(run(`delete from ${table}`, [])).rejects.toMatchObject({ code: "42501" });
      }
      await expect(run("update referral_terms set commercial_rate = 1", [])).rejects.toMatchObject({ code: "42501" });
    });
    await asClient(ownerUrl, async (client) => {
      await expect(client.query("delete from referral_lead_event")).rejects.toThrow(/solo permite agregar/);
    });
  });

  it("cada rol hace solo lo suyo", async () => {
    const { person, id: leadId } = await wonLead();
    for (const actor of [commercial, admin.actor, person.actor]) {
      await expect(listCommissions(actor)).rejects.toEqual(code("sin_permiso"));
      await expect(openCommission(actor, leadId)).rejects.toEqual(code("sin_permiso"));
    }
    for (const actor of [finance[0], admin.actor, person.actor]) {
      await expect(listLeads(actor, "activos")).rejects.toEqual(code("sin_permiso"));
    }
    for (const actor of [commercial, finance[0], person.actor]) {
      await expect(listTerms(actor)).rejects.toEqual(code("sin_permiso"));
      await expect(createTerms(actor, termsInput())).rejects.toEqual(code("sin_permiso"));
    }
  });

  it("sin condiciones vigentes el programa se cierra", async () => {
    const person = await referrerReady();
    await retireTerms(admin.actor, termsId);
    try {
      expect(await getProgram()).toBeUndefined();
      await expect(registerLead(person.actor, lead())).rejects.toEqual(code("no_disponible"));
      await expect(
        submitApplication({ name: "Persona", email: randomEmail(), phone: "3100000000", city: "Yopal", message: "", consent: true }),
      ).rejects.toEqual(code("no_disponible"));
    } finally {
      const again = await createTerms(admin.actor, termsInput("Condiciones ficticias 3"));
      await publishTerms(admin.actor, again.id);
      termsId = again.id;
    }
  });
});
