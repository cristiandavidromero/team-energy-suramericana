import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditEvent } from "@/db/schema";
import { alertUnexpected, DENIALS, LOGIN_FAILURES, noteLoginFailure, raiseAlert, routeName } from "@/lib/server/alerts";
import { toActionResult } from "@/lib/server/action";
import { closeDb, getDb } from "@/lib/server/db";
import { undefinedIfMissing } from "@/lib/server/errors";
import { createClientProject, createOrganization } from "@/lib/server/organizations";
import { getClientProject } from "@/lib/server/client-portal";
import { listMedia } from "@/lib/server/media";

import { Browser, clearLimits, createUser, signedIn } from "./helpers";
import { outbox } from "./outbox";

const alertsOf = (action: string) =>
  getDb().select().from(auditEvent).where(eq(auditEvent.action, `alerta.${action}`));
const alertEmails = () => outbox.filter((email) => email.subject.startsWith("Alerta de la plataforma"));

beforeEach(async () => {
  await clearLimits();
  outbox.length = 0;
});
afterAll(closeDb);

describe("alertas", () => {
  it("registran la alerta y avisan a los administradores activos, sin datos del error", async () => {
    const admin = await signedIn(["administrador"]);
    await raiseAlert("limpieza_fallida", { details: { prueba: 1 } });
    const [event] = await alertsOf("limpieza_fallida");
    expect(event).toMatchObject({ actorId: null, entityType: "sistema", entityId: "limpieza_fallida", details: { prueba: 1 } });
    const emails = alertEmails();
    expect(emails.map((email) => email.to)).toContain(admin.email);
    expect(emails[0].action.url).toMatch(/\/admin\/auditoria$/);
  });

  it("envían como máximo un correo por hora para cada tipo, aunque la alerta se repita", async () => {
    await signedIn(["administrador"]);
    for (const intento of [1, 2, 3]) await raiseAlert("error_inesperado", { details: { intento } });
    expect((await alertsOf("error_inesperado")).length).toBeGreaterThanOrEqual(3);
    const recipients = new Set(alertEmails().map((email) => email.to));
    expect(alertEmails().length).toBe(recipients.size);
  });

  it("avisan cuando hay muchos ingresos fallidos, contando las contraseñas equivocadas", async () => {
    await signedIn(["administrador"]);
    const user = await createUser([]);
    const browser = new Browser();
    const response = await browser.send("/sign-in/email", { email: user.email, password: "equivocada-123" });
    expect(response.status).toBe(401);
    // La contraseña equivocada ya contó: faltan las demás para llegar al umbral.
    for (let i = 1; i < LOGIN_FAILURES.threshold - 1; i++) await noteLoginFailure();
    expect(await alertsOf("ingresos_fallidos")).toEqual([]);
    await noteLoginFailure();
    expect(await alertsOf("ingresos_fallidos")).toHaveLength(1);
    await noteLoginFailure();
    expect(await alertsOf("ingresos_fallidos")).toHaveLength(1);
  });

  it("avisan cuando una cuenta prueba muchas veces datos ajenos, en la API, las acciones o las páginas", async () => {
    const admin = (await signedIn(["administrador"])).actor;
    const { id: organizationId } = await createOrganization(admin, "Empresa de las alertas");
    const { id: projectId } = await createClientProject(admin, organizationId, "Proyecto ajeno");
    const client = await signedIn(["cliente"]);

    // Páginas: el proyecto ajeno parece no existir, pero cuenta.
    for (let i = 0; i < DENIALS.threshold - 2; i++) {
      expect(await getClientProject(client.actor, projectId).catch(undefinedIfMissing)).toBeUndefined();
    }
    // Acciones del panel y API, con una persona sin permiso.
    const denied = await toActionResult(() => listMedia(client.actor));
    expect(denied).toMatchObject({ ok: false, code: "sin_permiso" });
    expect(await alertsOf("accesos_denegados")).toEqual([]);
    await getClientProject(client.actor, "no-es-un-id").catch(undefinedIfMissing);

    const [event] = await alertsOf("accesos_denegados");
    expect(event).toMatchObject({ entityType: "usuario", entityId: client.actor.userId, details: { intentos: DENIALS.threshold } });
    expect(alertEmails().length).toBeGreaterThan(0);
    expect(JSON.stringify(alertEmails())).not.toContain(client.email);
  });

  it("los errores inesperados se registran sin su texto", async () => {
    const result = await toActionResult(async () => {
      throw new TypeError("dato privado: persona@example.com");
    });
    expect(result).toMatchObject({ ok: false, code: "error" });
    await alertUnexpected("api GET /api/v1/prueba/[id]", new Error("otro dato privado"));
    const events = await alertsOf("error_inesperado");
    expect(events.map((event) => event.details)).toEqual(
      expect.arrayContaining([
        { origen: "acción del panel o del portal", tipo: "TypeError" },
        { origen: "api GET /api/v1/prueba/[id]", tipo: "Error" },
      ]),
    );
    expect(JSON.stringify(events)).not.toContain("privado");
  });

  it("las rutas se agrupan sin identificadores", () => {
    expect(routeName("/mi-team-energy/0b0e9c9e-1111-4222-8333-944455556666/pagos")).toBe("/mi-team-energy/[id]/pagos");
  });
});
