import { and, count, eq, isNull } from "drizzle-orm";
import pg from "pg";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditEvent, authSession, authUser, invitation, rateCounter, userRole } from "@/db/schema";
import { permissions, permissionsFor, roleNames } from "@/lib/roles";
import { authorize, loadAccess } from "@/lib/server/access";
import { listAudit } from "@/lib/server/audit";
import { closeDb, getDb } from "@/lib/server/db";
import {
  acceptInvitation,
  getInvitationStatus,
  inviteFirstAdmin,
  inviteUser,
  listInvitations,
  revokeInvitation,
} from "@/lib/server/invitations";
import { consumeLimit } from "@/lib/server/limits";
import { closeOtherSessions, confirmIdentity, listOwnSessions } from "@/lib/server/own-account";
import { createOrganization } from "@/lib/server/organizations";
import { listUsers, resetSecondFactor, setStaffRoles, setUserBlocked } from "@/lib/server/users";

import {
  Browser,
  clearLimits,
  createUser,
  enroll,
  lastToken,
  randomEmail,
  randomPassword,
  signedIn,
  tokenFrom,
  totpCode,
} from "./helpers";
import { appUrl, ownerUrl } from "./database";
import { emailFailure, outbox } from "./outbox";

const code = (value: string) => expect.objectContaining({ code: value });

async function asClient<T>(url: string, run: (client: pg.Client) => Promise<T>) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return await run(client);
  } finally {
    await client.end();
  }
}

beforeEach(async () => {
  await clearLimits();
  outbox.length = 0;
  emailFailure.enabled = false;
});

afterAll(async () => {
  await closeDb();
});

// Va primero: necesita una base sin administradores.
describe("primer administrador", () => {
  it("se invita una sola vez y entra con su propia contraseña", async () => {
    const email = randomEmail();
    const link = await inviteFirstAdmin({ email, name: "Primera persona" });
    const password = randomPassword();
    await expect(acceptInvitation({ token: tokenFrom(link), name: "Primera persona", password })).resolves.toEqual({ email });
    await expect(inviteFirstAdmin({ email: randomEmail(), name: "Otra persona" })).rejects.toEqual(code("conflicto"));

    const { browser } = await enroll({ email, password });
    const access = await loadAccess(getDb(), await browser.requireActor());
    expect(access).toMatchObject({ strong: true, confirmed: false });
    expect(access?.roles.toSorted()).toEqual(["administrador", "editor", "gestor_proyectos", "publicador"]);
  });
});

describe("base de datos", () => {
  it("la aplicación no puede cambiar ni borrar la auditoría, crear tablas ni borrar cuentas", async () => {
    await asClient(appUrl, async (client) => {
      for (const query of [
        "update audit_event set action = 'x'",
        "delete from audit_event",
        "truncate audit_event",
        "create table intrusa (id int)",
        "delete from auth_user",
        "update user_role set role = 'administrador'",
        "select * from drizzle.__drizzle_migrations",
      ]) {
        await expect(client.query(query), query).rejects.toMatchObject({ code: "42501" });
      }
    });
  });

  it("ni siquiera el dueño cambia la auditoría por error", async () => {
    await asClient(ownerUrl, async (client) => {
      for (const query of ["update audit_event set action = 'x'", "delete from audit_event", "truncate audit_event"]) {
        await expect(client.query(query), query).rejects.toThrow("solo permite agregar");
      }
    });
  });

  it("las revisiones no se cambian y cada contenido solo usa las suyas", async () => {
    await asClient(ownerUrl, async (client) => {
      const entry = async () =>
        (await client.query<{ id: string }>("insert into content_entry (type, position) values ('proyecto', 1) returning id")).rows[0].id;
      const [own, other] = [await entry(), await entry()];
      const { rows } = await client.query<{ id: string }>(
        "insert into content_revision (entry_id, number, schema_version, data) values ($1, 1, 1, '{}') returning id",
        [own],
      );
      const setDraft = "update content_entry set draft_revision_id = $1 where id = $2";
      await client.query(setDraft, [rows[0].id, own]);
      await expect(client.query(setDraft, [rows[0].id, other])).rejects.toMatchObject({ code: "23503" });
      // Las demás pruebas comparten esta base: este contenido no debe aparecer en sus listas.
      await client.query("update content_entry set draft_revision_id = null where id = $1", [own]);
      for (const query of ["update content_revision set number = 2", "delete from content_revision"]) {
        await expect(client.query(query), query).rejects.toThrow("solo permite agregar");
      }
    });
  });

  it("todas las tablas tienen permisos revisados", async () => {
    const granted = await asClient(ownerUrl, async (client) => {
      const { rows } = await client.query<{ t: string; p: string }>(
        `select c.relname t, string_agg(a.privilege_type, ',' order by a.privilege_type) p
         from pg_class c left join lateral (
           select * from aclexplode(c.relacl) x where x.grantee = 'team_energy_app'::regrole
         ) a on true
         where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' group by 1`,
      );
      return Object.fromEntries(rows.map(({ t, p }) => [t, p]));
    });
    const all = "DELETE,INSERT,SELECT,UPDATE";
    expect(granted).toEqual({
      audit_event: "INSERT,SELECT",
      auth_account: all,
      auth_rate_limit: all,
      auth_session: all,
      auth_two_factor: all,
      auth_user: "INSERT,SELECT,UPDATE",
      auth_verification: all,
      content_entry: "INSERT,SELECT,UPDATE",
      content_redirect: "DELETE,INSERT,SELECT",
      content_revision: "INSERT,SELECT",
      content_revision_media: "INSERT,SELECT",
      invitation: "INSERT,SELECT,UPDATE",
      media_asset: "DELETE,INSERT,SELECT,UPDATE",
      // En el portal, los cambios se permiten por columna (siguiente prueba).
      client_project: "INSERT,SELECT",
      monitoring_import: "INSERT,SELECT",
      monitoring_reading: "INSERT,SELECT",
      monitoring_source: "INSERT,SELECT",
      organization: "INSERT,SELECT",
      organization_member: "DELETE,INSERT,SELECT",
      payment_entry: "INSERT,SELECT",
      project_assignment: "DELETE,INSERT,SELECT",
      project_file: "INSERT,SELECT",
      project_file_access: "INSERT,SELECT",
      project_record: "INSERT,SELECT",
      project_stage: "DELETE,INSERT,SELECT",
      rate_counter: all,
      referral_acceptance: "INSERT,SELECT",
      referral_application: "INSERT,SELECT",
      referral_commission: "INSERT,SELECT",
      referral_commission_adjustment: "INSERT,SELECT",
      referral_commission_event: "INSERT,SELECT",
      referral_lead: "INSERT,SELECT",
      referral_lead_event: "INSERT,SELECT",
      referral_terms: "INSERT,SELECT",
      referrer: "INSERT,SELECT",
      support_case: "INSERT,SELECT",
      support_event: "INSERT,SELECT",
      user_role: "DELETE,INSERT,SELECT",
      work_log: "DELETE,INSERT,SELECT",
    });
  });

  it("en el portal, ninguna columna que define el dueño se puede cambiar", async () => {
    const columns = await asClient(ownerUrl, async (client) => {
      const { rows } = await client.query<{ t: string; c: string }>(
        `select c.relname t, string_agg(a.attname, ',' order by a.attname) c
         from pg_attribute a join pg_class c on c.oid = a.attrelid,
           lateral aclexplode(a.attacl) x
         where x.grantee = 'team_energy_app'::regrole and x.privilege_type = 'UPDATE' group by 1`,
      );
      return Object.fromEntries(rows.map(({ t, c }) => [t, c]));
    });
    expect(columns).toEqual({
      client_project: "data,name,payments_visible_at,schedule_visible_at,schema_version,updated_at,version,visible_at",
      monitoring_reading: "energy_wh,import_id,updated_at",
      monitoring_source: "name,provider,visible_at",
      organization: "name,suspended_at",
      organization_member: "can_see_payments",
      project_file: "status,visible_at",
      project_record: "archived_at,data,schema_version,stage_id,updated_at,version,visible_at",
      project_stage: "actual_end,actual_start,name,phase,planned_end,planned_start,position,progress,responsible,weight",
      referral_application: "reviewed_at,reviewed_by,status",
      referral_commission:
        "amount,approved_at,approved_by,base_amount,paid_by,paid_on,payment_reference,requested_at,requested_by,scheduled_on,status,updated_at,version",
      referral_lead: "applied_terms_id,duplicate_of,modality,modality_reason,status,updated_at,version",
      referral_terms: "published_at,retired_at,status",
      support_case: "assignee_id,priority,status,updated_at,version",
    });
  });
});

describe("ingreso", () => {
  it("no permite registrarse ni usar rutas fuera de la lista", async () => {
    const browser = new Browser();
    const email = randomEmail();
    const signUp = await browser.send("/sign-up/email", { email, password: randomPassword(), name: "Intruso" });
    expect(signUp.status).toBe(404);
    for (const route of ["/two-factor/disable", "/update-user", "/update-session", "/delete-user", "/change-email", "/two-factor/send-otp", "/sign-in/email/"]) {
      expect((await browser.send(route)).status, route).toBe(404);
    }
    for (const route of ["/get-session", "/list-sessions", "/sign-in/email"]) {
      expect((await browser.send(route, undefined, "GET")).status, route).toBe(404);
    }
    expect(await getDb().select().from(authUser).where(eq(authUser.email, email))).toHaveLength(0);
  });

  it("rechaza solicitudes de otro sitio o sin origen", async () => {
    const user = await createUser(["editor"]);
    for (const origin of ["https://otro-sitio.example", "null", undefined]) {
      const browser = new Browser();
      const original = browser.headers.bind(browser);
      browser.headers = () => {
        const headers = original();
        if (origin) headers.set("origin", origin);
        else headers.delete("origin");
        return headers;
      };
      expect((await browser.send("/sign-in/email", user)).status, String(origin)).toBe(403);
      expect(await browser.actor()).toBeUndefined();
    }
  });

  it("la contraseña sola no da permisos, aunque la persona sea administradora", async () => {
    const user = await createUser(["administrador"]);
    const browser = new Browser();
    expect((await browser.send("/sign-in/email", user)).status).toBe(200);
    const actor = await browser.requireActor();
    expect(await loadAccess(getDb(), actor)).toMatchObject({ strong: false });
    await expect(listUsers(actor)).rejects.toEqual(code("sin_permiso"));
  });

  it("pide el segundo factor en cada ingreso y no recuerda dispositivos", async () => {
    const user = await signedIn(["editor"]);
    const browser = new Browser();
    for (let i = 0; i < 2; i++) {
      const signIn = await browser.send("/sign-in/email", { email: user.email, password: user.password });
      expect(signIn.body).toMatchObject({ twoFactorRedirect: true });
      expect(await browser.actor()).toBeUndefined();
      const verified = await browser.send("/two-factor/verify-totp", {
        code: await totpCode(user.totpURI),
        trustDevice: true,
      });
      expect(verified.status).toBe(200);
      expect(await loadAccess(getDb(), await browser.requireActor())).toMatchObject({ strong: true, confirmed: false });
      await browser.send("/sign-out");
      expect(await browser.actor()).toBeUndefined();
    }
  });

  it("al activar el segundo factor cierra las sesiones que solo usaron la contraseña", async () => {
    const user = await createUser(["administrador"]);
    const attacker = new Browser();
    await attacker.send("/sign-in/email", user);
    const stolen = await attacker.requireActor();

    const { browser } = await enroll(user);
    expect(await attacker.actor()).toBeUndefined();
    expect(await loadAccess(getDb(), stolen)).toBeUndefined();
    expect(await loadAccess(getDb(), await browser.requireActor())).toMatchObject({ strong: true });
  });

  it("una sesión sin segundo factor no sirve si la cuenta ya lo tiene activo", async () => {
    const user = await createUser(["administrador"]);
    const weak = new Browser();
    await weak.send("/sign-in/email", user);
    const actor = await weak.requireActor();
    // Simula un ingreso que ocurrió justo mientras se activaba el segundo factor.
    await getDb().update(authUser).set({ twoFactorEnabled: true }).where(eq(authUser.id, user.id));

    expect(await loadAccess(getDb(), actor)).toMatchObject({ strong: false });
    await expect(listUsers(actor)).rejects.toEqual(code("sin_permiso"));
    expect((await weak.send("/two-factor/generate-backup-codes", { password: user.password })).status).toBe(403);
    expect(
      (await weak.send("/change-password", { currentPassword: user.password, newPassword: randomPassword() })).status,
    ).toBe(403);
  });

  it("con la sesión abierta no se pueden probar códigos", async () => {
    const user = await signedIn(["editor"]);
    const totp = await user.browser.send("/two-factor/verify-totp", { code: await totpCode(user.totpURI) });
    expect(totp.status).toBe(403);
    const backup = await user.browser.send("/two-factor/verify-backup-code", { code: user.backupCodes[0] });
    expect(backup.status).toBe(403);
  });

  it("un código de recuperación sirve una sola vez", async () => {
    const user = await signedIn(["editor"]);
    const attempt = async () => {
      const browser = new Browser();
      await browser.send("/sign-in/email", { email: user.email, password: user.password });
      const result = await browser.send("/two-factor/verify-backup-code", { code: user.backupCodes[0] });
      return { result, browser };
    };
    const first = await attempt();
    expect(first.result.status).toBe(200);
    expect(await loadAccess(getDb(), await first.browser.requireActor())).toMatchObject({ strong: true });
    expect((await attempt()).result.status).not.toBe(200);
  });

  it("limita los intentos por cuenta, aunque cambie la dirección IP", async () => {
    const user = await createUser(["editor"]);
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const result = await new Browser(`10.9.0.${i + 1}`).send("/sign-in/email", {
        email: i % 2 ? user.email.toUpperCase() : user.email,
        password: "contraseña incorrecta",
      });
      statuses.push(result.status);
    }
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(401));
    expect(statuses[10]).toBe(429);
    expect((await new Browser("10.9.1.1").send("/sign-in/email", user)).status).toBe(429);
  });

  it("limita los intentos por dirección IP", async () => {
    const browser = new Browser("10.8.0.1");
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await browser.send("/sign-in/email", { email: randomEmail(), password: "incorrecta-123" })).status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  });
});

describe("contraseñas", () => {
  it("el enlace sirve una vez, cierra las sesiones y no salta el segundo factor", async () => {
    const user = await signedIn(["editor"]);
    const browser = new Browser();
    await browser.send("/request-password-reset", { email: user.email });
    const token = lastToken();
    expect(new URL(outbox[0].action.url).search).toBe("");

    const newPassword = randomPassword();
    expect((await browser.send("/reset-password", { token, newPassword: "corta" })).status).toBe(400);
    expect((await browser.send("/reset-password", { token, newPassword })).status).toBe(200);
    expect((await browser.send("/reset-password", { token, newPassword: randomPassword() })).status).toBe(400);
    expect(await loadAccess(getDb(), user.actor)).toBeUndefined();

    const next = new Browser();
    const signIn = await next.send("/sign-in/email", { email: user.email, password: newPassword });
    expect(signIn.body).toMatchObject({ twoFactorRedirect: true });
    expect(await next.actor()).toBeUndefined();
  });

  it("no revela si un correo tiene cuenta y no le escribe a cuentas bloqueadas", async () => {
    const blocked = await createUser(["editor"]);
    await getDb().update(authUser).set({ blockedAt: new Date() }).where(eq(authUser.id, blocked.id));
    const known = await new Browser().send("/request-password-reset", { email: blocked.email });
    const unknown = await new Browser().send("/request-password-reset", { email: randomEmail() });
    expect(known).toEqual(unknown);
    expect(outbox).toHaveLength(0);
  });

  it("cambiar la contraseña conserva la sesión segura y cierra las demás", async () => {
    const user = await signedIn(["editor"]);
    const other = new Browser();
    await other.send("/sign-in/email", { email: user.email, password: user.password });
    await other.send("/two-factor/verify-totp", { code: await totpCode(user.totpURI) });
    const otherActor = await other.requireActor();

    const result = await user.browser.send("/change-password", {
      currentPassword: user.password,
      newPassword: randomPassword(),
      // Las demás sesiones se cierran aunque el navegador pida lo contrario.
      revokeOtherSessions: false,
    });
    expect(result.status).toBe(200);
    expect(await loadAccess(getDb(), otherActor)).toBeUndefined();
    // La sesión actual sigue abierta, pero hay que volver a confirmar la identidad.
    expect(await loadAccess(getDb(), await user.browser.requireActor())).toMatchObject({ strong: true, confirmed: false });
    const [logged] = await getDb()
      .select({ total: count() })
      .from(auditEvent)
      .where(and(eq(auditEvent.actorId, user.id), eq(auditEvent.action, "contrasena.cambiada")));
    expect(logged.total).toBe(1);
  });
});

describe("invitaciones", () => {
  it("sirven una sola vez, incluso con dos solicitudes simultáneas", async () => {
    const admin = await signedIn(["administrador"]);
    const email = randomEmail();
    await inviteUser(admin.actor, { email: email.toUpperCase(), name: "Nueva persona", roles: ["editor", "soporte"] });
    const token = lastToken();

    const results = await Promise.allSettled(
      [1, 2, 3].map(() => acceptInvitation({ token, name: "Nueva persona", password: randomPassword() })),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    // Al abrir otra vez el enlace, ya no se ofrece crear el usuario.
    expect(await getInvitationStatus(token)).toEqual({ status: "usada" });
    expect(await getInvitationStatus("codigo-inventado")).toEqual({ status: "no_valida" });

    const users = await listUsers(admin.actor);
    expect(users.filter((u) => u.email === email)).toMatchObject([{ roles: ["editor", "soporte"], twoFactorEnabled: false }]);
    await expect(inviteUser(admin.actor, { email, name: "Repetida", roles: ["editor"] })).rejects.toEqual(code("conflicto"));
  });

  it("no guarda el código del enlace y rechaza los vencidos, anulados o reemplazados", async () => {
    const admin = await signedIn(["administrador"]);
    const accept = (token: string) => acceptInvitation({ token, name: "Persona", password: randomPassword() });
    const email = randomEmail();

    await inviteUser(admin.actor, { email, name: "Persona", roles: ["editor"] });
    const replaced = lastToken();
    const [stored] = await getDb().select().from(invitation).where(eq(invitation.email, email));
    expect(JSON.stringify(stored)).not.toContain(replaced);

    await inviteUser(admin.actor, { email, name: "Persona", roles: ["editor"] });
    const expired = lastToken();
    expect(await getInvitationStatus(expired)).toEqual({ status: "valida", email });
    expect(await getInvitationStatus(replaced)).toEqual({ status: "no_valida" });
    await expect(accept(replaced)).rejects.toEqual(code("no_encontrado"));
    await getDb()
      .update(invitation)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(and(eq(invitation.email, email), isNull(invitation.revokedAt)));
    await expect(accept(expired)).rejects.toEqual(code("no_encontrado"));

    const other = randomEmail();
    await inviteUser(admin.actor, { email: other, name: "Persona", roles: ["editor"] });
    const revoked = lastToken();
    const pending = (await listInvitations(admin.actor)).find((i) => i.email === other);
    await revokeInvitation(admin.actor, pending?.id ?? "");
    await expect(accept(revoked)).rejects.toEqual(code("no_encontrado"));
    await expect(revokeInvitation(admin.actor, "no-es-un-id")).rejects.toEqual(code("no_encontrado"));
  });

  it("se anula si el correo falla", async () => {
    const admin = await signedIn(["administrador"]);
    const email = randomEmail();
    emailFailure.enabled = true;
    await expect(inviteUser(admin.actor, { email, name: "Persona", roles: ["editor"] })).rejects.toEqual(code("no_disponible"));
    expect((await listInvitations(admin.actor)).some((i) => i.email === email)).toBe(false);
  });

  it("no acepta contraseñas cortas ni roles externos", async () => {
    const admin = await signedIn(["administrador"]);
    const email = randomEmail();
    // @ts-expect-error Los roles externos se asignan desde sus portales.
    await expect(inviteUser(admin.actor, { email, name: "Persona", roles: ["cliente"] })).rejects.toThrow();
    await inviteUser(admin.actor, { email, name: "Persona", roles: ["editor"] });
    await expect(acceptInvitation({ token: lastToken(), name: "Persona", password: "corta" })).rejects.toThrow();
  });

  it("se anulan cuando quien invitó pierde el acceso", async () => {
    const admin = await signedIn(["administrador"]);
    const leaving = await signedIn(["administrador"]);
    const invite = async () => {
      await inviteUser(leaving.actor, { email: randomEmail(), name: "Persona", roles: ["administrador"] });
      return lastToken();
    };
    const first = await invite();
    await setStaffRoles(admin.actor, leaving.id, ["editor"]);
    await expect(acceptInvitation({ token: first, name: "X Y", password: randomPassword() })).rejects.toEqual(code("no_encontrado"));

    await setStaffRoles(admin.actor, leaving.id, ["administrador"]);
    const second = await invite();
    await setUserBlocked(admin.actor, leaving.id, true);
    await expect(acceptInvitation({ token: second, name: "X Y", password: randomPassword() })).rejects.toEqual(code("no_encontrado"));
  });
});

describe("permisos", () => {
  it("cada rol tiene solo los permisos acordados", () => {
    const admin = ["auditoria.ver", "clientes.gestionar", "contenido.eliminar", "contenido.ver", "panel.entrar", "referidos.condiciones", "usuarios.gestionar", "usuarios.ver"];
    const staff = ["panel.entrar"];
    const expected: Record<(typeof roleNames)[number], string[]> = {
      administrador: admin,
      editor: ["archivos.gestionar", "contenido.editar", "contenido.ver", ...staff],
      publicador: ["contenido.eliminar", "contenido.publicar", "contenido.ver", ...staff],
      gestor_proyectos: [...staff, "proyectos_privados.gestionar"],
      comercial: [...staff, "referidos.gestionar"],
      finanzas: ["comisiones.gestionar", "pagos.gestionar", ...staff],
      soporte: [...staff, "soporte.atender"],
      cliente: ["portal.entrar"],
      referidor: ["referidos.entrar"],
    };
    for (const role of roleNames) expect([...permissionsFor([role])].sort(), role).toEqual(expected[role]);
    expect([...permissionsFor(roleNames)].sort()).toEqual([...permissions].sort());
  });

  it.each(roleNames.filter((role) => role !== "administrador"))(
    "%s no puede ver ni gestionar usuarios ni la auditoría",
    async (role) => {
      const { actor } = await signedIn([role]);
      const target = await createUser(["editor"]);
      for (const attempt of [
        () => listUsers(actor),
        () => listInvitations(actor),
        () => listAudit(actor),
        () => inviteUser(actor, { email: randomEmail(), name: "Persona", roles: ["administrador"] }),
        () => revokeInvitation(actor, crypto.randomUUID()),
        () => setStaffRoles(actor, target.id, ["administrador"]),
        () => setStaffRoles(actor, actor.userId, ["administrador"]),
        () => setUserBlocked(actor, target.id, true),
        () => resetSecondFactor(actor, target.id),
      ]) {
        await expect(attempt()).rejects.toEqual(code("sin_permiso"));
      }
    },
  );

  it("no acepta una sesión que no es de esa persona", async () => {
    const admin = await signedIn(["administrador"]);
    const editor = await signedIn(["editor"]);
    await expect(listUsers({ userId: admin.id, sessionId: editor.actor.sessionId })).rejects.toEqual(code("sin_sesion"));
    await expect(listUsers({ userId: editor.id, sessionId: admin.actor.sessionId })).rejects.toEqual(code("sin_sesion"));
  });

  it("los cambios de roles tienen efecto inmediato y conservan los roles externos", async () => {
    const admin = await signedIn(["administrador"]);
    const other = await signedIn(["administrador", "cliente"]);
    await expect(listUsers(other.actor)).resolves.toBeDefined();
    await setStaffRoles(admin.actor, other.id, ["editor"]);
    await expect(listUsers(other.actor)).rejects.toEqual(code("sin_permiso"));
    const roles = await getDb().select({ role: userRole.role }).from(userRole).where(eq(userRole.userId, other.id));
    expect(roles.map((r) => r.role).sort()).toEqual(["cliente", "editor"]);
  });

  it("bloquear cierra las sesiones e impide entrar; reactivar lo permite de nuevo", async () => {
    const admin = await signedIn(["administrador"]);
    const user = await signedIn(["editor"]);
    await setUserBlocked(admin.actor, user.id, true);
    expect(await user.browser.actor()).toBeUndefined();

    const attempt = new Browser();
    await attempt.send("/sign-in/email", { email: user.email, password: user.password });
    await attempt.send("/two-factor/verify-totp", { code: await totpCode(user.totpURI) });
    expect(await attempt.actor()).toBeUndefined();
    expect(await getDb().select().from(authSession).where(eq(authSession.userId, user.id))).toHaveLength(0);

    await setUserBlocked(admin.actor, user.id, false);
    const again = new Browser();
    await again.send("/sign-in/email", { email: user.email, password: user.password });
    await again.send("/two-factor/verify-totp", { code: await totpCode(user.totpURI) });
    expect(await loadAccess(getDb(), await again.requireActor())).toMatchObject({ strong: true });
  });

  it("nadie cambia su propio acceso", async () => {
    const admin = await signedIn(["administrador"]);
    await expect(setStaffRoles(admin.actor, admin.id, ["editor"])).rejects.toEqual(code("sin_permiso"));
    await expect(setUserBlocked(admin.actor, admin.id, true)).rejects.toEqual(code("sin_permiso"));
    await expect(resetSecondFactor(admin.actor, admin.id)).rejects.toEqual(code("sin_permiso"));
  });

  it("dos administradores no pueden bloquearse entre sí al mismo tiempo", async () => {
    for (let i = 0; i < 5; i++) {
      await clearLimits();
      const [a, b] = [await signedIn(["administrador"]), await signedIn(["administrador"])];
      const results = await Promise.allSettled([
        setUserBlocked(a.actor, b.id, true),
        setUserBlocked(b.actor, a.id, true),
      ]);
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    }
  });

  it("restablecer el segundo factor obliga a activarlo de nuevo", async () => {
    const admin = await signedIn(["administrador"]);
    const user = await signedIn(["editor"]);
    await resetSecondFactor(admin.actor, user.id);
    expect(await user.browser.actor()).toBeUndefined();
    const { browser } = await enroll(user);
    expect(await loadAccess(getDb(), await browser.requireActor())).toMatchObject({ strong: true });
  });
});

describe("confirmación de identidad", () => {
  it("ninguna acción vuelve a pedir el código: basta con el que se pidió al ingresar", async () => {
    const admin = await signedIn(["administrador"], { confirmed: false });
    const target = await createUser(["editor"]);
    await expect(setUserBlocked(admin.actor, target.id, true)).resolves.toBeUndefined();
    await expect(createOrganization(admin.actor, `Empresa ${target.id}`)).resolves.toBeDefined();
    // Sin el segundo factor del ingreso, sigue sin permiso.
    const passwordOnly = await createUser(["administrador"]);
    const browser = new Browser();
    expect((await browser.send("/sign-in/email", passwordOnly)).status).toBe(200);
    await expect(createOrganization(await browser.requireActor(), `Otra ${target.id}`)).rejects.toEqual(code("sin_permiso"));
  });

  it("rechaza códigos incorrectos, limita los intentos y no acepta cookies de otra persona", async () => {
    const admin = await signedIn(["administrador"], { confirmed: false });
    const other = await signedIn(["administrador"], { confirmed: false });
    await expect(
      confirmIdentity(admin.actor, other.browser.headers(), await totpCode(other.totpURI)),
    ).rejects.toEqual(code("sin_sesion"));

    const valid = await totpCode(admin.totpURI);
    const wrong = valid === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) {
      await expect(confirmIdentity(admin.actor, admin.browser.headers(), wrong)).rejects.toEqual(code("datos_invalidos"));
    }
    await expect(confirmIdentity(admin.actor, admin.browser.headers(), valid)).rejects.toEqual(code("demasiados_intentos"));
    expect(await loadAccess(getDb(), admin.actor)).toMatchObject({ confirmed: false });
  });
});

describe("cuenta propia, auditoría y límites", () => {
  it("cada persona ve y cierra solo sus sesiones", async () => {
    const user = await signedIn(["editor"]);
    const other = await signedIn(["editor"]);
    const second = new Browser();
    await second.send("/sign-in/email", { email: user.email, password: user.password });
    await second.send("/two-factor/verify-totp", { code: await totpCode(user.totpURI) });

    const sessions = await listOwnSessions(user.actor);
    expect(sessions).toHaveLength(2);
    expect(JSON.stringify(sessions)).not.toContain("token");
    expect(await closeOtherSessions(user.actor)).toBe(1);
    expect(await second.actor()).toBeUndefined();
    expect(await loadAccess(getDb(), other.actor)).toBeDefined();
  });

  it("registra los cambios sin secretos y pagina sin repetir", async () => {
    const admin = await signedIn(["administrador"]);
    const target = await createUser(["editor"]);
    await setStaffRoles(admin.actor, target.id, ["publicador"]);
    const first = await listAudit(admin.actor);
    expect(first.events[0]).toMatchObject({
      actorId: admin.id,
      action: "usuario.roles_cambiados",
      entityId: target.id,
      details: { antes: ["editor"], despues: ["publicador"] },
    });

    const ids: number[] = [];
    let cursor: number | undefined;
    do {
      const page = await listAudit(admin.actor, cursor);
      ids.push(...page.events.map((event) => event.id));
      cursor = page.next;
    } while (cursor !== undefined);
    expect(new Set(ids).size).toBe(ids.length);
    const [{ total }] = await getDb().select({ total: count() }).from(auditEvent);
    expect(ids).toHaveLength(total);

    const everything = JSON.stringify(await getDb().select().from(auditEvent));
    for (const secret of [admin.password, ...admin.backupCodes]) expect(everything).not.toContain(secret);
  });

  it("si el cambio falla, tampoco queda en la auditoría", async () => {
    const admin = await signedIn(["administrador"]);
    const before = (await listAudit(admin.actor)).events[0].id;
    await expect(
      getDb().transaction(async (tx) => {
        await authorize(tx, admin.actor, "usuarios.gestionar");
        await tx.insert(auditEvent).values({ actorId: admin.id, action: "x", entityType: "x", entityId: "x" });
        throw new Error("falla simulada");
      }),
    ).rejects.toThrow("falla simulada");
    expect((await listAudit(admin.actor)).events[0].id).toBe(before);
  });

  it("el límite cuenta bien las solicitudes simultáneas, se reinicia y no guarda la clave", async () => {
    const key = `prueba:${randomEmail()}`;
    const results = await Promise.all(Array.from({ length: 20 }, () => consumeLimit(key, 5, 60_000)));
    expect(results.filter(Boolean)).toHaveLength(5);
    const rows = await getDb().select().from(rateCounter);
    expect(rows).toHaveLength(1);
    expect(rows[0].key).not.toContain("example");

    await getDb().update(rateCounter).set({ resetAt: new Date(Date.now() - 1000) });
    expect(await consumeLimit(key, 5, 60_000)).toBe(true);
  });
});
