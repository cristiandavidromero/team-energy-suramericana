import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { deflateSync } from "node:zlib";

import { eq } from "drizzle-orm";
import pg from "pg";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  auditEvent,
  clientProject,
  invitation,
  organizationMember,
  projectFile,
  projectFileAccess,
  projectRecord,
  projectStage,
  userRole,
} from "@/db/schema";
import { emptyValues } from "@/lib/cms/fields";
import { cleanFileName } from "@/lib/portal/file-limits";
import { recordKinds, type RecordKind } from "@/lib/portal/kinds";
import { checkPdf } from "@/lib/portal/pdf";
import { projectInfoFields, recordTypes, type RecordData } from "@/lib/portal/record-types";
import { constructionTemplate } from "@/lib/portal/construction-template";
import { overallProgress, stagesSchema, type Stage } from "@/lib/portal/schedule";
import type { Role } from "@/lib/roles";
import { authorize, loadAccess, type Actor } from "@/lib/server/access";
import { getClientProject, listClientProjects } from "@/lib/server/client-portal";
import { closeDb, getDb } from "@/lib/server/db";
import { acceptInvitation } from "@/lib/server/invitations";
import {
  createRecord,
  getManagedProject,
  getManagedRecord,
  getManagerPreview,
  listManagedProjects,
  listManagedRecords,
  saveProject,
  saveRecord,
  saveStages,
  setProjectVisible,
  setRecordArchived,
  setRecordVisible,
  setScheduleVisible,
} from "@/lib/server/managed-projects";
import {
  addMember,
  createClientProject,
  createOrganization,
  getOrganization,
  listOrganizations,
  removeMember,
  revokeClientInvitation,
  setOrganizationSuspended,
  setProjectManager,
} from "@/lib/server/organizations";
import { closeOtherSessions, listOwnSessions } from "@/lib/server/own-account";
import { authorizeProjectUpload, openProjectFile, setFileVisible, uploadProjectFile } from "@/lib/server/project-files";
import { homeFor } from "@/lib/server/session";
import { setStaffRoles, setUserBlocked } from "@/lib/server/users";

import { appUrl, ownerUrl } from "./database";
import { Browser, clearLimits, createUser, enroll, lastToken, randomEmail, randomPassword, signedIn } from "./helpers";

const code = (value: string) => expect.objectContaining({ code: value });
const folder = mkdtempSync(path.join(os.tmpdir(), "team-energy-privado-"));
process.env.LOCAL_PRIVATE_DIR = folder;

/** Ingresa solo con la contraseña, como un cliente que no activó el segundo factor. */
async function passwordOnly(roles: Role[]) {
  const user = await createUser(roles);
  const browser = new Browser();
  const { status } = await browser.send("/sign-in/email", { email: user.email, password: user.password });
  expect(status).toBe(200);
  return { ...user, browser, actor: await browser.requireActor() };
}

let admin: Awaited<ReturnType<typeof signedIn>>;
let manager: Actor;
let otherManager: Actor;

beforeAll(async () => {
  await clearLimits();
  admin = await signedIn(["administrador"]);
  manager = (await signedIn(["gestor_proyectos"])).actor;
  otherManager = (await signedIn(["gestor_proyectos"])).actor;
});
beforeEach(clearLimits);
afterAll(async () => {
  await closeDb();
  rmSync(folder, { recursive: true, force: true });
});

async function asClient(connectionString: string, run: (client: pg.Client) => Promise<void>) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await run(client);
  } finally {
    await client.end();
  }
}

let counter = 0;

/** Empresa con un cliente y un proyecto. El proyecto empieza oculto. */
async function setup(assigned: Actor = manager) {
  counter += 1;
  const { id: organizationId } = await createOrganization(admin.actor, `Empresa ficticia ${counter}`);
  const { id: projectId } = await createClientProject(admin.actor, organizationId, `Proyecto ficticio ${counter}`);
  // Los proyectos nuevos ya son visibles; estas pruebas revisan lo que pasa mientras están ocultos.
  await getDb()
    .update(clientProject)
    .set({ visibleAt: null, scheduleVisibleAt: null })
    .where(eq(clientProject.id, projectId));
  await setProjectManager(admin.actor, projectId, assigned.userId, true);
  const client = await passwordOnly([]);
  await addMember(admin.actor, organizationId, { email: client.email, name: "Cliente ficticio" });
  return { organizationId, projectId, client, manager: assigned };
}

async function showProject({ projectId, manager: owner }: { projectId: string; manager: Actor }) {
  const { version, name } = await getManagedProject(owner, projectId);
  await saveProject(owner, projectId, version, {
    name,
    info: { ...emptyValues(projectInfoFields), estado: "en_ejecucion" },
  });
  await setProjectVisible(owner, projectId, true);
}

const samples: RecordData = {
  documento: { nombre: "Plano ficticio", descripcion: "" },
  tramite: { fecha: "2026-01-10", titulo: "Avance ficticio", estado: "radicado", radicado: "", descripcion: "" },
  certificacion: { nombre: "Certificado ficticio", estado: "pendiente", entidad: "", emision: "", vencimiento: "" },
  equipo: { tipo: "Inversor", marca: "Marca ficticia", modelo: "M1", cantidad: 1, seriales: "" },
  garantia: {
    titulo: "Garantía ficticia",
    emisor: "Empresa ficticia",
    inicio: "2026-01-01",
    fin: "2027-01-01",
    alcance: "Alcance",
    condiciones: "Condiciones",
  },
  foto: { fecha: "2026-01-10", descripcion: "Foto ficticia" },
  mantenimiento: {
    fecha: "2026-02-01",
    estado: "programado",
    tipo: "preventivo",
    descripcion: "Visita ficticia",
    hallazgos: "",
  },
};

const add = (project: { projectId: string; manager: Actor }, kind: RecordKind, stageId = "") =>
  createRecord(project.manager, project.projectId, kind, { data: samples[kind], stageId });

const pdf = (body = "", id = "x") =>
  Buffer.from(`%PDF-1.7\n% ${id}\n1 0 obj\n<< /Type /Catalog ${body} >>\nendobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`, "latin1");

let fileId = 0;
const upload = (project: { projectId: string; manager: Actor }, recordId: string, bytes = pdf("", String((fileId += 1)))) =>
  uploadProjectFile(project.manager, project.projectId, recordId, { name: "Plano.pdf", bytes });

async function read(actor: Actor, id: string) {
  const { stream, ...details } = await openProjectFile(actor, id);
  return { ...details, content: Buffer.from(await new Response(stream).arrayBuffer()) };
}

/** Documento visible, con un archivo visible. */
/** Un registro con archivo, que empieza oculto (los documentos ahora se ven siempre: se usa una garantía). */
async function visibleDocument(project: { projectId: string; manager: Actor }) {
  const record = await add(project, "garantia");
  const file = await upload(project, record.id);
  await setFileVisible(project.manager, project.projectId, file.id, true);
  await setRecordVisible(project.manager, project.projectId, record.id, true);
  return { recordId: record.id, fileId: file.id };
}

/* ------------------------------------------------------------------ */

describe("acceso al portal", () => {
  it("un cliente entra con su contraseña, pero no al panel", async () => {
    const { client } = await setup();
    const access = await loadAccess(getDb(), client.actor);
    expect(access).toMatchObject({ portal: true, strong: false });
    expect(homeFor(access!)).toBe("/mi-team-energy");
    expect(await listClientProjects(client.actor)).toEqual([]);
    await expect(authorize(getDb(), client.actor, "panel.entrar")).rejects.toEqual(code("sin_permiso"));
    await expect(authorize(getDb(), client.actor, "portal.entrar")).rejects.toEqual(code("sin_permiso"));
  });

  it("si activa el segundo factor, la contraseña ya no basta", async () => {
    const { client } = await setup();
    const { browser } = await enroll(client);
    // Se cerró la sesión que solo usó la contraseña.
    await expect(listClientProjects(client.actor)).rejects.toEqual(code("sin_sesion"));
    expect(await listClientProjects(await browser.requireActor())).toEqual([]);
  });

  it("una persona del equipo siempre necesita el segundo factor, aunque también sea cliente", async () => {
    const { client } = await setup();
    await setStaffRoles(admin.actor, client.id, ["soporte"]);
    const access = await loadAccess(getDb(), client.actor);
    expect(access).toMatchObject({ portal: false });
    expect(homeFor(access!)).toBe("/acceso/activar");
    await expect(listClientProjects(client.actor)).rejects.toEqual(code("sin_permiso"));
    await expect(listOwnSessions(client.actor)).rejects.toEqual(code("sin_permiso"));
  });

  it("sin el rol o con la cuenta bloqueada no hay acceso", async () => {
    const nobody = await passwordOnly([]);
    await expect(listClientProjects(nobody.actor)).rejects.toEqual(code("sin_permiso"));
    expect(homeFor((await loadAccess(getDb(), nobody.actor))!)).toBe("/acceso/sin-permiso");

    const { client } = await setup();
    await setUserBlocked(admin.actor, client.id, true);
    await expect(listClientProjects(client.actor)).rejects.toEqual(code("sin_sesion"));
  });

  it("un cliente administra solo sus propias sesiones", async () => {
    const [{ client }, other] = [await setup(), await setup()];
    const second = new Browser();
    await second.send("/sign-in/email", { email: client.email, password: client.password });
    expect(await listOwnSessions(client.actor)).toHaveLength(2);
    expect(await closeOtherSessions(client.actor)).toBe(1);
    expect(await second.actor()).toBeUndefined();
    expect(await listClientProjects(other.client.actor)).toEqual([]);
  });
});

describe("empresas e invitaciones", () => {
  it("solo un administrador hace cambios, sin pedir otra vez el código", async () => {
    const { organizationId, projectId, client } = await setup();
    const unconfirmed = await signedIn(["administrador"], { confirmed: false });
    const attempts = (actor: Actor) => [
      () => createOrganization(actor, "Otra empresa"),
      () => setOrganizationSuspended(actor, organizationId, true),
      () => addMember(actor, organizationId, { email: randomEmail(), name: "Persona" }),
      () => removeMember(actor, organizationId, client.id),
      () => createClientProject(actor, organizationId, "Otro proyecto"),
      () => setProjectManager(actor, projectId, actor.userId, true),
      () => revokeClientInvitation(actor, organizationId, crypto.randomUUID()),
    ];
    await expect(attempts(unconfirmed.actor)[0]()).resolves.toBeDefined();
    for (const actor of [manager, client.actor]) {
      for (const attempt of [
        ...attempts(actor),
        () => listOrganizations(actor),
        () => getOrganization(actor, organizationId),
      ]) {
        await expect(attempt()).rejects.toEqual(code("sin_permiso"));
      }
    }
  });

  it("la invitación da acceso solo a la empresa indicada y sirve una vez", async () => {
    const [target, other] = [await setup(), await setup()];
    await showProject(target);
    await showProject(other);

    const email = randomEmail();
    expect(await addMember(admin.actor, target.organizationId, { email, name: "Invitada" })).toEqual({ invited: true });
    expect((await getOrganization(admin.actor, target.organizationId)).invitations).toMatchObject([{ email }]);
    expect((await getOrganization(admin.actor, other.organizationId)).invitations).toEqual([]);

    const token = lastToken();
    const password = randomPassword();
    // Los datos adicionales del navegador no cuentan.
    const extra = { organizationId: other.organizationId, roles: ["administrador"] };
    await acceptInvitation({ token, name: "Persona invitada", password, ...extra });
    await expect(acceptInvitation({ token, name: "Otra vez", password })).rejects.toEqual(code("no_encontrado"));

    const browser = new Browser();
    await browser.send("/sign-in/email", { email, password });
    const actor = await browser.requireActor();
    expect((await loadAccess(getDb(), actor))?.roles).toEqual(["cliente"]);
    expect((await listClientProjects(actor)).map(({ id }) => id)).toEqual([target.projectId]);
    await expect(getClientProject(actor, other.projectId)).rejects.toEqual(code("no_encontrado"));
  });

  it("la base no acepta una invitación de cliente sin empresa ni con otros roles", async () => {
    const { organizationId } = await setup();
    const base = { email: randomEmail(), name: "Persona", expiresAt: new Date(Date.now() + 1000) };
    for (const values of [
      { roles: ["cliente"] as Role[] },
      { roles: ["cliente", "administrador"] as Role[], organizationId },
      { roles: ["administrador"] as Role[], organizationId },
    ]) {
      await expect(
        getDb().insert(invitation).values({ ...base, ...values, tokenHash: crypto.randomUUID() }),
      ).rejects.toThrow();
    }
  });

  it("una invitación se anula solo desde su empresa", async () => {
    const [one, two] = [await setup(), await setup()];
    await addMember(admin.actor, one.organizationId, { email: randomEmail(), name: "Persona" });
    const token = lastToken();
    const [pending] = (await getOrganization(admin.actor, one.organizationId)).invitations;
    await expect(revokeClientInvitation(admin.actor, two.organizationId, pending.id)).rejects.toEqual(
      code("no_encontrado"),
    );
    await revokeClientInvitation(admin.actor, one.organizationId, pending.id);
    await expect(
      acceptInvitation({ token, name: "Persona", password: randomPassword() }),
    ).rejects.toEqual(code("no_encontrado"));
  });

  it("al quitar a una persona o suspender la empresa, el acceso termina de inmediato", async () => {
    const project = await setup();
    const { client, organizationId, projectId } = project;
    await showProject(project);
    const { fileId: id } = await visibleDocument(project);
    expect((await read(client.actor, id)).bytes).toBeGreaterThan(0);

    await setOrganizationSuspended(admin.actor, organizationId, true);
    expect(await listClientProjects(client.actor)).toEqual([]);
    await expect(getClientProject(client.actor, projectId)).rejects.toEqual(code("no_encontrado"));
    await expect(openProjectFile(client.actor, id)).rejects.toEqual(code("no_encontrado"));
    await setOrganizationSuspended(admin.actor, organizationId, false);
    expect((await getClientProject(client.actor, projectId)).id).toBe(projectId);

    // Sin proyectos ni otros roles, su cuenta se elimina y su sesión termina.
    await removeMember(admin.actor, organizationId, client.id);
    await expect(getClientProject(client.actor, projectId)).rejects.toEqual(code("sin_sesion"));
    await expect(openProjectFile(client.actor, id)).rejects.toEqual(code("sin_sesion"));
    expect(await getDb().select().from(userRole).where(eq(userRole.userId, client.id))).toEqual([]);
  });

  it("si la persona está en dos empresas, quitarla de una conserva la otra", async () => {
    const [one, two] = [await setup(), await setup()];
    await showProject(one);
    await showProject(two);
    expect(
      await addMember(admin.actor, two.organizationId, { email: one.client.email, name: "Cliente" }),
    ).toEqual({ invited: false });
    expect(await listClientProjects(one.client.actor)).toHaveLength(2);
    await removeMember(admin.actor, one.organizationId, one.client.id);
    expect((await listClientProjects(one.client.actor)).map(({ id }) => id)).toEqual([two.projectId]);
  });

  it("un administrador no puede darse acceso a una empresa ni asignar a quien no es gestor", async () => {
    const { organizationId, projectId, client } = await setup();
    await expect(
      addMember(admin.actor, organizationId, { email: admin.email, name: "Administrador" }),
    ).rejects.toEqual(code("sin_permiso"));
    for (const userId of [admin.id, client.id, "no-existe"]) {
      await expect(setProjectManager(admin.actor, projectId, userId, true)).rejects.toEqual(code("datos_invalidos"));
    }
  });

  it("no permite dos empresas con el mismo nombre", async () => {
    await createOrganization(admin.actor, "Nombre Único");
    await expect(createOrganization(admin.actor, " nombre único ")).rejects.toEqual(code("conflicto"));
  });
});

describe("separación entre clientes", () => {
  it("nadie ve ni cambia los datos de otro cliente", async () => {
    const [mine, other] = [await setup(), await setup(otherManager)];
    await showProject(mine);
    await showProject(other);
    const { recordId, fileId: secret } = await visibleDocument(other);
    const { version } = await getManagedRecord(otherManager, other.projectId, recordId);

    // Lectura como cliente: otro cliente, el gestor de otro proyecto y un administrador.
    expect((await listClientProjects(mine.client.actor)).map(({ id }) => id)).toEqual([mine.projectId]);
    await expect(getClientProject(mine.client.actor, other.projectId)).rejects.toEqual(code("no_encontrado"));
    for (const actor of [manager, admin.actor]) {
      await expect(getClientProject(actor, other.projectId)).rejects.toEqual(code("sin_permiso"));
    }
    for (const actor of [mine.client.actor, manager, admin.actor]) {
      await expect(openProjectFile(actor, secret)).rejects.toEqual(code("no_encontrado"));
    }

    // Trabajo del gestor en un proyecto que no tiene asignado.
    const work = (actor: Actor) => [
      () => getManagedProject(actor, other.projectId),
      () => getManagerPreview(actor, other.projectId),
      () => listManagedRecords(actor, other.projectId, "documento"),
      () => getManagedRecord(actor, other.projectId, recordId),
      () => saveProject(actor, other.projectId, 1, { name: "Robado", info: emptyValues(projectInfoFields) }),
      () => saveStages(actor, other.projectId, 1, []),
      () => setProjectVisible(actor, other.projectId, false),
      () => setScheduleVisible(actor, other.projectId, false),
      () => createRecord(actor, other.projectId, "equipo", { data: samples.equipo, stageId: "" }),
      () => saveRecord(actor, other.projectId, recordId, version, { data: samples.documento, stageId: "" }),
      () => setRecordVisible(actor, other.projectId, recordId, false),
      () => setRecordArchived(actor, other.projectId, recordId, true),
      () => authorizeProjectUpload(actor, other.projectId, recordId),
      () => uploadProjectFile(actor, other.projectId, recordId, { name: "x.pdf", bytes: pdf() }),
      () => setFileVisible(actor, other.projectId, secret, false),
    ];
    for (const attempt of work(manager)) await expect(attempt()).rejects.toEqual(code("no_encontrado"));
    // El administrador y los clientes no son gestores, ni siquiera en su propia empresa.
    for (const actor of [admin.actor, mine.client.actor, other.client.actor]) {
      for (const attempt of work(actor)) await expect(attempt()).rejects.toEqual(code("sin_permiso"));
    }
    expect((await listManagedProjects(manager)).map(({ id }) => id)).not.toContain(other.projectId);
  });

  it("no sirve combinar un proyecto propio con un registro, una etapa o un archivo ajeno", async () => {
    const [mine, other] = [await setup(), await setup(otherManager)];
    await showProject(other);
    const { recordId, fileId: secret } = await visibleDocument(other);
    const [stage] = (await getManagedProject(otherManager, other.projectId)).stages;
    const { version, stages } = await getManagedProject(manager, mine.projectId);
    const photo = await add(mine, "foto");

    for (const attempt of [
      () => getManagedRecord(manager, mine.projectId, recordId),
      () => saveRecord(manager, mine.projectId, recordId, 1, { data: samples.documento, stageId: "" }),
      () => setRecordVisible(manager, mine.projectId, recordId, false),
      () => setRecordArchived(manager, mine.projectId, recordId, true),
      () => authorizeProjectUpload(manager, mine.projectId, recordId),
      () => uploadProjectFile(manager, mine.projectId, recordId, { name: "x.pdf", bytes: pdf() }),
      () => setFileVisible(manager, mine.projectId, secret, false),
      () => createRecord(manager, mine.projectId, "foto", { data: samples.foto, stageId: stage.id }),
      () => saveRecord(manager, mine.projectId, photo.id, 1, { data: samples.foto, stageId: stage.id }),
      () => saveStages(manager, mine.projectId, version, [...stages.slice(1), stage]),
    ]) {
      await expect(attempt()).rejects.toEqual(code("no_encontrado"));
    }
    // El cliente ajeno tampoco consigue el archivo, y no cambió nada.
    await expect(openProjectFile(mine.client.actor, secret)).rejects.toEqual(code("no_encontrado"));
    expect((await read(other.client.actor, secret)).name).toBe("Plano.pdf");
  });

  it("la respuesta es igual si el dato es de otro cliente o no existe", async () => {
    const [mine, other] = [await setup(), await setup(otherManager)];
    await showProject(other);
    const { fileId: secret } = await visibleDocument(other);
    const failure = (promise: Promise<unknown>) => promise.then(() => "abierto", (error: Error) => JSON.stringify([error.message, error]));

    for (const actor of [mine.client.actor, manager]) {
      const missing = await failure(openProjectFile(actor, crypto.randomUUID()));
      expect(await failure(openProjectFile(actor, secret))).toBe(missing);
      expect(await failure(openProjectFile(actor, "../secreto"))).toBe(missing);
    }
    expect(await failure(getClientProject(mine.client.actor, other.projectId))).toBe(
      await failure(getClientProject(mine.client.actor, crypto.randomUUID())),
    );
    expect(await failure(getManagedProject(manager, other.projectId))).toBe(
      await failure(getManagedProject(manager, crypto.randomUUID())),
    );
  });

  it("un gestor pierde el acceso al quitarle el proyecto o el rol", async () => {
    const person = await signedIn(["gestor_proyectos"]);
    const project = await setup(person.actor);
    const { fileId: id } = await visibleDocument(project);
    expect((await read(person.actor, id)).bytes).toBeGreaterThan(0);

    await setProjectManager(admin.actor, project.projectId, person.id, false);
    await expect(getManagedProject(person.actor, project.projectId)).rejects.toEqual(code("no_encontrado"));
    await expect(openProjectFile(person.actor, id)).rejects.toEqual(code("no_encontrado"));

    await setProjectManager(admin.actor, project.projectId, person.id, true);
    await setStaffRoles(admin.actor, person.id, ["editor"]);
    await expect(getManagedProject(person.actor, project.projectId)).rejects.toEqual(code("sin_permiso"));
    await expect(openProjectFile(person.actor, id)).rejects.toEqual(code("no_encontrado"));
    // Sigue en la lista para poder quitarlo, pero como inactivo.
    expect((await getOrganization(admin.actor, project.organizationId)).managers).toContainEqual(
      expect.objectContaining({ id: person.id, active: false }),
    );
  });

  it("la base impide mezclar proyectos y cambiar de dueño, aunque falle el código", async () => {
    const [mine, other] = [await setup(), await setup(otherManager)];
    const { recordId, fileId: file } = await visibleDocument(other);
    const [stage] = await getDb().select().from(projectStage).where(eq(projectStage.projectId, other.projectId));
    const photo = await add(mine, "foto");

    // Códigos de PostgreSQL: cada intento debe fallar por la razón correcta.
    const [denied, foreignKey, check] = ["42501", "23503", "23514"];
    const statements: [string, string, unknown[]][] = [
      // Cambiar de dueño.
      [denied, "update client_project set organization_id = $1 where id = $2", [mine.organizationId, other.projectId]],
      [denied, "update project_record set project_id = $1 where id = $2", [mine.projectId, recordId]],
      [denied, "update project_file set project_id = $1 where id = $2", [mine.projectId, file]],
      [denied, "update project_file set record_id = $1 where id = $2", [photo.id, file]],
      [denied, "update project_file set storage_key = $1 where id = $2", [crypto.randomUUID(), file]],
      [denied, "update project_stage set project_id = $1 where id = $2", [mine.projectId, stage.id]],
      [denied, "update organization_member set organization_id = $1", [mine.organizationId]],
      // Relacionar datos de dos proyectos.
      [foreignKey, "update project_record set stage_id = $1 where id = $2", [stage.id, photo.id]],
      [
        foreignKey,
        `insert into project_file (project_id, record_id, number, name, content_type, bytes, sha256, storage, storage_key, uploaded_by)
         values ($1, $2, 9, 'x.pdf', 'application/pdf', 1, 'x', 'local', $3, $4)`,
        [mine.projectId, recordId, crypto.randomUUID(), manager.userId],
      ],
      [
        foreignKey,
        "insert into project_file_access (project_id, file_id, user_id) values ($1, $2, $3)",
        [mine.projectId, file, manager.userId],
      ],
      // Borrar o cambiar lo que se debe conservar.
      [denied, "delete from client_project where id = $1", [other.projectId]],
      [denied, "delete from project_record where id = $1", [recordId]],
      [denied, "delete from project_file where id = $1", [file]],
      [denied, "delete from project_file_access", []],
      [denied, "update project_file_access set user_id = 'otro'", []],
      // Dejar visible un archivo que no pasó la revisión.
      [check, "update project_file set status = 'cuarentena' where id = $1", [file]],
    ];
    await asClient(appUrl, async (client) => {
      for (const [expected, statement, values] of statements) {
        await expect(client.query(statement, values), statement).rejects.toMatchObject({ code: expected });
      }
    });
    await read(otherManager, file);
    await asClient(ownerUrl, async (client) => {
      await expect(client.query("delete from project_file_access")).rejects.toThrow(/solo permite agregar/);
    });
  });
});

describe("lo que ve el cliente", () => {
  it("todo lo nuevo empieza oculto y solo aparece lo marcado como visible", async () => {
    const project = await setup();
    const { client, projectId } = project;
    await expect(getClientProject(client.actor, projectId)).rejects.toEqual(code("no_encontrado"));
    // Falta el estado del proyecto.
    await expect(setProjectVisible(manager, projectId, true)).rejects.toEqual(code("datos_invalidos"));
    await showProject(project);

    const created = new Map<RecordKind, string>();
    for (const kind of recordKinds) created.set(kind, (await add(project, kind)).id);
    expect(await getClientProject(client.actor, projectId)).toMatchObject({ records: [], stages: [] });

    for (const kind of ["tramite", "certificacion", "equipo", "mantenimiento"] as const) {
      await setRecordVisible(manager, projectId, created.get(kind)!, true);
    }
    for (const kind of ["garantia", "foto"] as const) {
      await expect(setRecordVisible(manager, projectId, created.get(kind)!, true), kind).rejects.toEqual(
        code("datos_invalidos"),
      );
    }
    // Los documentos se marcan visibles al crearlos, pero el cliente no ve nada hasta que tengan un archivo revisado.
    await expect(setRecordVisible(manager, projectId, created.get("documento")!, true)).resolves.toBeUndefined();
    const view = await getClientProject(client.actor, projectId);
    expect(view.records.map(({ kind }) => kind)).toEqual(["tramite", "certificacion", "equipo", "mantenimiento"]);
    expect(await getManagerPreview(manager, projectId)).toEqual(view);

    await setRecordArchived(manager, projectId, created.get("equipo")!, true);
    expect((await getClientProject(client.actor, projectId)).records.map(({ kind }) => kind)).not.toContain("equipo");
    await expect(setRecordVisible(manager, projectId, created.get("equipo")!, true)).rejects.toEqual(code("conflicto"));
    await setRecordArchived(manager, projectId, created.get("equipo")!, false);
    expect((await getClientProject(client.actor, projectId)).records.map(({ kind }) => kind)).not.toContain("equipo");

    await setProjectVisible(manager, projectId, false);
    await expect(getClientProject(client.actor, projectId)).rejects.toEqual(code("no_encontrado"));
    expect(await listClientProjects(client.actor)).toEqual([]);
  });

  it("no incluye datos internos", async () => {
    const project = await setup();
    await showProject(project);
    const { fileId: id } = await visibleDocument(project);
    const [row] = await getDb().select().from(projectFile).where(eq(projectFile.id, id));
    const text = JSON.stringify(await getClientProject(project.client.actor, project.projectId));
    expect(text).toContain(id);
    for (const secret of [row.storageKey, row.sha256, row.uploadedBy, project.organizationId, "storage"]) {
      expect(text).not.toContain(secret);
    }
  });

  it("no permite dejar incompleto lo que ya se ve, ni emitir un certificado sin fecha o soporte", async () => {
    const project = await setup();
    const { projectId } = project;
    await showProject(project);
    const { version, name } = await getManagedProject(manager, projectId);
    await expect(
      saveProject(manager, projectId, version, { name, info: emptyValues(projectInfoFields) }),
    ).rejects.toEqual(code("datos_invalidos"));

    const { id } = await add(project, "certificacion");
    await setRecordVisible(manager, projectId, id, true);
    const issued = { ...samples.certificacion, estado: "emitida" as const };
    await expect(saveRecord(manager, projectId, id, 1, { data: issued, stageId: "" })).rejects.toEqual(
      code("datos_invalidos"),
    );
    await saveRecord(manager, projectId, id, 1, { data: { ...issued, emision: "2026-01-01" }, stageId: "" });
    // Emitida y sin soporte visible: el cliente deja de verla y el gestor lo sabe.
    expect((await getClientProject(project.client.actor, projectId)).records).toEqual([]);
    expect((await listManagedRecords(manager, projectId, "certificacion")).records).toMatchObject([
      { id, waitingForFile: true },
    ]);
    const file = await upload(project, id);
    await setFileVisible(manager, projectId, file.id, true);
    expect((await getClientProject(project.client.actor, projectId)).records).toMatchObject([{ id }]);
  });

  it("si dos personas guardan, la segunda recibe un aviso y no pisa el cambio", async () => {
    const project = await setup();
    const { projectId } = project;
    const { version, stages } = await getManagedProject(manager, projectId);
    await saveStages(manager, projectId, version, stages);
    await expect(saveStages(manager, projectId, version, stages)).rejects.toEqual(code("conflicto"));
    const info = emptyValues(projectInfoFields);
    await expect(saveProject(manager, projectId, version, { name: "Otro", info })).rejects.toEqual(code("conflicto"));

    const { id } = await add(project, "equipo");
    const save = () => saveRecord(manager, projectId, id, 1, { data: samples.equipo, stageId: "" });
    const results = await Promise.allSettled([save(), save()]);
    expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("los cambios quedan en la auditoría sin copiar los datos del cliente", async () => {
    const project = await setup();
    await showProject(project);
    await visibleDocument(project);
    const events = await getDb().select().from(auditEvent).where(eq(auditEvent.entityId, project.projectId));
    expect(events.map(({ action }) => action)).toEqual(
      expect.arrayContaining([
        "proyecto_privado.creado",
        "proyecto_privado.gestor_asignado",
        "proyecto_privado.datos_guardados",
        "proyecto_privado.mostrado",
        "proyecto_privado.registro_creado",
        "archivo_privado.subido",
        "archivo_privado.revisado",
        "archivo_privado.mostrado",
        "proyecto_privado.registro_mostrado",
      ]),
    );
    expect(JSON.stringify(events)).not.toMatch(/Plano/);
  });
});

describe("cronograma y avance", () => {
  const stage = (changes: Partial<Stage> = {}): Stage => ({
    id: "",
    name: "Etapa",
    phase: "",
    responsible: "",
    weight: 50,
    progress: 0,
    plannedStart: "",
    plannedEnd: "",
    actualStart: "",
    actualEnd: "",
    ...changes,
  });

  it("calcula peso × avance y no redondea hacia arriba", () => {
    const half = { weight: 50, progress: 100 };
    expect(overallProgress([half, { weight: 50, progress: 0 }])).toBe(50);
    expect(overallProgress([half, { weight: 50, progress: 99 }])).toBe(99);
    expect(overallProgress([{ weight: 99, progress: 100 }, { weight: 1, progress: 99 }])).toBe(99);
    expect(overallProgress([half, half])).toBe(100);
    for (const weights of [[], [50, 49], [50, 51]]) {
      expect(overallProgress(weights.map((weight) => ({ weight, progress: 100 }))), String(weights)).toBeUndefined();
    }
  });

  it("rechaza fechas y avances que no coinciden", () => {
    for (const bad of [
      { progress: 10 },
      { progress: 100, actualStart: "2026-01-01" },
      { progress: 50, actualStart: "2026-01-01", actualEnd: "2026-02-01" },
      { plannedStart: "2026-02-01", plannedEnd: "2026-01-01" },
      { progress: 100, actualStart: "2026-02-01", actualEnd: "2026-01-01" },
      { weight: 101 },
      { weight: 1.5 },
      { progress: -1 },
      { name: " " },
      { plannedStart: "2026-02-31" },
    ]) {
      expect(stagesSchema.safeParse([stage(bad)]).success, JSON.stringify(bad)).toBe(false);
    }
    expect(
      stagesSchema.safeParse([stage({ progress: 100, actualStart: "2026-01-01", actualEnd: "2026-01-01" })]).success,
    ).toBe(true);
  });

  it("empieza con la plantilla de construcción, sin fechas, y el peso siempre se calcula por fase", async () => {
    const project = await setup();
    const { projectId, client } = project;
    await showProject(project);
    await setScheduleVisible(manager, projectId, true);
    let current = await getManagedProject(manager, projectId);
    expect(current.stages.map(({ name }) => name)).toEqual(constructionTemplate.map(({ name }) => name));
    expect(current.stages[0]).toMatchObject({ phase: constructionTemplate[0].phase, responsible: "team_energy_cliente" });
    expect(current.stages.every(({ plannedStart, plannedEnd, progress }) => !plannedStart && !plannedEnd && progress === 0)).toBe(true);
    expect(current.progress).toBe(0);

    // Una actividad más en la fase 1: la fase conserva su 20 % y lo reparte entre 6.
    const extra = { ...current.stages[0], id: "", name: "Visita técnica", weight: 99 };
    await saveStages(manager, projectId, current.version, [extra, ...current.stages]);
    current = await getManagedProject(manager, projectId);
    const phase1 = current.stages.filter(({ phase }) => phase === constructionTemplate[0].phase);
    expect(phase1).toHaveLength(6);
    expect(phase1.reduce((sum, { weight }) => sum + weight, 0)).toBe(20);
    expect(current.stages.reduce((sum, { weight }) => sum + weight, 0)).toBe(100);

    // Con solo dos actividades de la fase 1, cada una pesa 50 %, aunque se envíe otro peso.
    const two = [
      { ...current.stages[0], weight: 10, progress: 100, actualStart: "2026-01-01", actualEnd: "2026-01-20" },
      { ...current.stages[1], weight: 10 },
    ];
    await saveStages(manager, projectId, current.version, two);
    const view = await getClientProject(client.actor, projectId);
    expect(view.progress).toBe(50);
    expect(view.stages.map(({ weight }) => weight)).toEqual([50, 50]);
    await setScheduleVisible(manager, projectId, false);
    expect(await getClientProject(client.actor, projectId)).toMatchObject({ stages: [] });
  });

  it("no borra una etapa que tiene fotos y solo muestra su nombre si el cronograma es visible", async () => {
    const project = await setup();
    const { projectId, client } = project;
    await showProject(project);
    const { version, stages } = await getManagedProject(manager, projectId);
    const photo = await add(project, "foto", stages[0].id);
    await expect(saveStages(manager, projectId, version, stages.slice(1))).rejects.toEqual(code("conflicto"));
    await expect(add(project, "equipo", stages[0].id)).rejects.toEqual(code("datos_invalidos"));

    const image = await sharp({ create: { width: 20, height: 20, channels: 3, background: "#123456" } }).png().toBuffer();
    const file = await upload(project, photo.id, image);
    await setFileVisible(manager, projectId, file.id, true);
    await setRecordVisible(manager, projectId, photo.id, true);
    expect((await getClientProject(client.actor, projectId)).records[0].stage).toBeUndefined();

    await saveStages(manager, projectId, version, stages.map((item, i) => ({ ...item, weight: i === 0 ? 100 : 0 })));
    await setScheduleVisible(manager, projectId, true);
    expect((await getClientProject(client.actor, projectId)).records[0].stage).toBe(stages[0].name);
  });
});

describe("archivos privados", () => {
  it("cada nivel debe ser visible, y cada entrega queda registrada", async () => {
    const project = await setup();
    const { projectId, client } = project;
    const { recordId, fileId: id } = await visibleDocument(project);
    const opens = () => read(client.actor, id).then(() => true, () => false);

    expect(await opens()).toBe(false); // El proyecto sigue oculto.
    await showProject(project);
    expect(await opens()).toBe(true);
    await setRecordVisible(manager, projectId, recordId, false);
    expect(await opens()).toBe(false);
    await setRecordVisible(manager, projectId, recordId, true);
    await setFileVisible(manager, projectId, id, false);
    expect(await opens()).toBe(false);
    await read(manager, id);

    const log = await getDb().select().from(projectFileAccess).where(eq(projectFileAccess.fileId, id));
    // Solo las dos entregas reales: los intentos rechazados no cuentan.
    expect(log.map(({ userId }) => userId)).toEqual([client.id, manager.userId]);
    expect((await getManagedRecord(manager, projectId, recordId)).deliveries).toHaveLength(2);
  });

  it("una versión nueva empieza oculta y conserva la anterior", async () => {
    const project = await setup();
    await showProject(project);
    const { recordId, fileId: first } = await visibleDocument(project);
    const second = await upload(project, recordId);
    expect(second.number).toBe(2);

    const numbers = async () =>
      (await getClientProject(project.client.actor, project.projectId)).records[0].files.map(({ number }) => number);
    expect(await numbers()).toEqual([1]);
    await expect(openProjectFile(project.client.actor, second.id)).rejects.toEqual(code("no_encontrado"));
    await setFileVisible(manager, project.projectId, second.id, true);
    expect(await numbers()).toEqual([2, 1]);
    expect((await read(manager, first)).bytes).toBeGreaterThan(0);
  });

  it("dos cargas al mismo tiempo reciben números distintos", async () => {
    const project = await setup();
    const { id } = await add(project, "documento");
    const results = await Promise.all([upload(project, id), upload(project, id), upload(project, id)]);
    expect(results.map(({ number }) => number).sort()).toEqual([1, 2, 3]);
  });

  it("nadie puede abrir ni mostrar un archivo en cuarentena", async () => {
    const project = await setup();
    await showProject(project);
    const { id: recordId } = await add(project, "documento");
    const [row] = await getDb()
      .insert(projectFile)
      .values({
        projectId: project.projectId,
        recordId,
        number: 1,
        name: "cuarentena.pdf",
        contentType: "application/pdf",
        bytes: 1,
        sha256: "x",
        storage: "local",
        storageKey: crypto.randomUUID(),
        uploadedBy: manager.userId,
      })
      .returning();
    expect(row.status).toBe("cuarentena");
    for (const actor of [manager, project.client.actor]) {
      await expect(openProjectFile(actor, row.id)).rejects.toEqual(code("no_encontrado"));
    }
    await expect(setFileVisible(manager, project.projectId, row.id, true)).rejects.toEqual(code("conflicto"));
  });

  it("decide por el contenido real y según el tipo de registro", async () => {
    const project = await setup();
    const image = await sharp({ create: { width: 10, height: 10, channels: 3, background: "red" } }).jpeg().toBuffer();
    const [document, photo, equipment] = [
      await add(project, "documento"),
      await add(project, "foto"),
      await add(project, "equipo"),
    ];
    const before = readdirSync(folder).length;
    for (const [record, bytes] of [
      [document, Buffer.from("<html><script>alert(1)</script>")],
      [document, Buffer.from("MZ programa")],
      [document, Buffer.alloc(0)],
      [document, Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3])],
      [photo, pdf()],
      [equipment, image],
    ] as const) {
      await expect(upload(project, record.id, bytes as Buffer<ArrayBuffer>)).rejects.toEqual(code("datos_invalidos"));
    }
    expect(readdirSync(folder)).toHaveLength(before);
    expect(await getDb().select().from(projectFile).where(eq(projectFile.projectId, project.projectId))).toEqual([]);
  });

  it("quita la ubicación de las fotos y las guarda con un nombre al azar", async () => {
    const project = await setup();
    const { id: recordId } = await add(project, "foto");
    const source = await sharp({ create: { width: 30, height: 20, channels: 3, background: "blue" } })
      .withExif({ IFD0: { Copyright: "DATO-OCULTO" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "5/1 20/1 0/1" } })
      .jpeg()
      .toBuffer();
    expect((await sharp(source).metadata()).exif).toBeDefined();

    const { id } = await upload(project, recordId, source);
    const result = await read(manager, id);
    expect(result.contentType).toBe("image/jpeg");
    expect((await sharp(result.content).metadata()).exif).toBeUndefined();
    expect(result.content.toString("latin1")).not.toContain("DATO-OCULTO");

    const [row] = await getDb().select().from(projectFile).where(eq(projectFile.id, id));
    expect(readdirSync(folder)).toContain(row.storageKey);
    expect(readFileSync(path.join(folder, row.storageKey))).toEqual(result.content);
    expect(row.storageKey).not.toContain(id);
  });

  it("rechaza y borra un PDF con contenido activo, pero conserva el registro", async () => {
    const project = await setup();
    const { id: recordId } = await add(project, "documento");
    const before = readdirSync(folder).length;
    await expect(
      upload(project, recordId, pdf("/OpenAction << /S /JavaScript /JS (app.alert(1)) >>")),
    ).rejects.toEqual(code("datos_invalidos"));
    expect(readdirSync(folder)).toHaveLength(before);
    const [row] = await getDb().select().from(projectFile).where(eq(projectFile.recordId, recordId));
    expect(row).toMatchObject({ status: "rechazado", visibleAt: null });
    await expect(openProjectFile(manager, row.id)).rejects.toEqual(code("no_encontrado"));
  });

  it("no funciona en producción hasta tener el almacén privado", async () => {
    const project = await setup();
    const { recordId, fileId: id } = await visibleDocument(project);
    const env = process.env as Record<string, string | undefined>;
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";
    try {
      await expect(authorizeProjectUpload(manager, project.projectId, recordId)).rejects.toEqual(code("no_disponible"));
      await expect(openProjectFile(manager, id)).rejects.toEqual(code("no_disponible"));
    } finally {
      env.NODE_ENV = previous;
    }
  });
});

describe("revisión de PDF y nombres", () => {
  const stream = (header: string, content: Buffer) =>
    Buffer.concat([
      Buffer.from(`%PDF-1.7\n1 0 obj\n<< ${header} /Length ${content.length} >>\nstream\n`, "latin1"),
      content,
      Buffer.from("\nendstream\nendobj\ntrailer << >>\n%%EOF", "latin1"),
    ]);

  it("acepta un PDF normal, aunque una foto contenga letras parecidas", () => {
    expect(checkPdf(pdf())).toBeUndefined();
    expect(checkPdf(pdf("/OpenAction [1 0 R /Fit]"))).toBeUndefined();
    expect(checkPdf(stream("/Subtype /Image", Buffer.from("datos /JS /Launch datos")))).toBeUndefined();
    expect(checkPdf(stream("/Type /ObjStm /Filter /FlateDecode", deflateSync("1 0 << /Type /Page >>")))).toBeUndefined();
  });

  it("rechaza contenido activo, también escondido o comprimido", () => {
    for (const body of [
      "/S /JavaScript",
      "/JS (x)",
      "/J#53 (x)",
      "/#4a#61vaScript 2 0 R",
      "/S /Launch",
      "/Names << /EmbeddedFiles 3 0 R >>",
      "/AcroForm << /XFA 1 0 R >>",
      "/S /SubmitForm",
      "/Encrypt 5 0 R",
    ]) {
      expect(checkPdf(pdf(body)), body).toBeDefined();
    }
    const hidden = deflateSync("1 0 << /S /JavaScript /JS (x) >>");
    expect(checkPdf(stream("/Type /ObjStm /Filter /FlateDecode", hidden))).toMatch(/activo/);
    expect(checkPdf(stream("/Type /Obj#53tm /Filter [ /FlateDecode ]", hidden))).toMatch(/activo/);
  });

  it("rechaza lo que no puede revisar", () => {
    expect(checkPdf(Buffer.from("hola"))).toBeDefined();
    expect(checkPdf(Buffer.from("%PDF-1.7\n1 0 obj"))).toBeDefined();
    expect(checkPdf(Buffer.from("%PDF-1.7\n1 0 obj << >>\nstream\nsin final\n%%EOF"))).toBeDefined();
    expect(checkPdf(stream("/Type /ObjStm /Filter /LZWDecode", Buffer.from("x")))).toBeDefined();
    expect(checkPdf(stream("/Type /ObjStm /Filter [/ASCIIHexDecode /FlateDecode]", Buffer.from("x")))).toBeDefined();
    expect(checkPdf(stream("/Type /ObjStm /Filter /FlateDecode", Buffer.from("dañado")))).toBeDefined();
    // Un archivo pequeño que crece a 60 MB al descomprimirlo.
    const bomb = deflateSync(Buffer.alloc(60 * 1024 * 1024));
    expect(checkPdf(stream("/Type /ObjStm /Filter /FlateDecode", bomb))).toBeDefined();
  });

  it("limpia los nombres y usa la extensión real", () => {
    expect(cleanFileName("Plano eléctrico.dwg", "pdf")).toBe("Plano eléctrico.pdf");
    expect(cleanFileName("../../etc/passwd", "pdf")).toBe("passwd.pdf");
    expect(cleanFileName("C:\\carpeta\\foto.png", "jpg")).toBe("foto.jpg");
    expect(cleanFileName('a"\r\nSet-Cookie: x=1;.pdf', "pdf")).toBe("a Set-Cookie x=1.pdf");
    expect(cleanFileName("factura\u202egpj.exe", "pdf")).toBe("factura gpj.pdf");
    expect(cleanFileName("...", "pdf")).toBe("archivo.pdf");
    expect(cleanFileName("a".repeat(300), "pdf").length).toBeLessThan(110);
  });
});

describe("tipos de registro", () => {
  it("todos tienen ejemplos completos y sus datos vacíos no se pueden mostrar", async () => {
    const project = await setup();
    for (const kind of recordKinds) {
      const { id } = await createRecord(manager, project.projectId, kind, {
        data: emptyValues(recordTypes[kind].fields),
        stageId: "",
      });
      if (!recordTypes[kind].alwaysVisible) {
        await expect(setRecordVisible(manager, project.projectId, id, true), kind).rejects.toEqual(
          code("datos_invalidos"),
        );
      }
      await expect(
        createRecord(manager, project.projectId, kind, { data: { ...samples[kind], extra: 1 }, stageId: "" }),
      ).rejects.toThrow();
    }
    expect(await getDb().select().from(clientProject).where(eq(clientProject.id, project.projectId))).toHaveLength(1);
    expect(await getDb().select().from(projectRecord).where(eq(projectRecord.projectId, project.projectId))).toHaveLength(
      recordKinds.length,
    );
    expect(
      await getDb().select().from(organizationMember).where(eq(organizationMember.organizationId, project.organizationId)),
    ).toHaveLength(1);
  });
});
