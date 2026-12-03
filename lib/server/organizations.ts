import "server-only";

import { and, asc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";

import {
  authUser,
  clientProject,
  invitation,
  organization,
  organizationMember,
  paymentEntry,
  projectAssignment,
  projectStage,
  userRole,
} from "@/db/schema";
import { emptyValues } from "@/lib/cms/fields";
import { PORTAL_SCHEMA_VERSION, projectInfoFields } from "@/lib/portal/record-types";
import { templateWithoutDates } from "@/lib/portal/construction-template";

import { authorize, type Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { createInvitation, deliverOrCancel } from "./invitations";
import { removePrivateFile } from "./private-storage";
import { eraseIfRoleless } from "./users";
import { lockUserManagement } from "./user-lock";

// Empresas, sus usuarios y los gestores de cada proyecto. Este permiso no deja
// ver los datos ni los documentos de los proyectos: para eso hay que ser gestor
// y estar asignado (ver managed-projects.ts).

const name = (message: string) =>
  z.string().trim().min(2, message).max(120, "Use máximo 120 caracteres.");
const organizationName = name("Escriba el nombre de la empresa.");
const projectName = name("Escriba el nombre del proyecto.");

const memberSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Escriba un correo válido.")),
  name: z.string().trim().min(2, "Escriba el nombre.").max(80, "Use máximo 80 caracteres."),
});

/**
 * Cuenta principal de la empresa: queda asignada a todos los proyectos y no se
 * puede quitar (pedido del usuario, 2 de diciembre de 2026).
 */
export const PERMANENT_MANAGER_EMAIL = (process.env.PERMANENT_MANAGER_EMAIL || "teamenergysuramerica@gmail.com").toLowerCase();

/** Id de la cuenta principal, si existe, está activa y es gestora de proyectos. */
async function permanentManagerId(tx: Executor) {
  const [row] = await tx
    .select({ id: authUser.id })
    .from(authUser)
    .innerJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "gestor_proyectos")))
    .where(and(eq(authUser.email, PERMANENT_MANAGER_EMAIL), isNull(authUser.blockedAt), isNull(authUser.deletedAt)));
  return row?.id;
}

const missing = () => new ServiceError("no_encontrado", "La empresa o el proyecto no existe.");

function requireId(value: string) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw missing();
  return id.data;
}

/**
 * Cambio de empresas o accesos: de uno en uno, con permiso e identidad
 * confirmada. Usa el mismo turno que los cambios de usuarios.
 */
async function manage<T>(actor: Actor, change: (tx: Executor) => Promise<T>) {
  return getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    await authorize(tx, actor, "clientes.gestionar");
    return change(tx);
  });
}

async function findOrganization(tx: Executor, organizationId: string) {
  const [row] = await tx.select().from(organization).where(eq(organization.id, requireId(organizationId)));
  if (!row) throw missing();
  return row;
}

/* ---------- Lectura ---------- */

export async function listOrganizations(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "clientes.gestionar");
    return tx
      .select({
        id: organization.id,
        name: organization.name,
        suspendedAt: organization.suspendedAt,
        members: sql<number>`(select count(*)::int from ${organizationMember} m where m.organization_id = ${organization}.id)`,
        projects: sql<number>`(select count(*)::int from ${clientProject} p where p.organization_id = ${organization}.id)`,
      })
      .from(organization)
      .orderBy(asc(sql`lower(${organization.name})`));
  });
}

/** Una empresa, sus usuarios, sus proyectos y sus gestores. Sin datos de los proyectos. */
export async function getOrganization(actor: Actor, organizationId: string) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "clientes.gestionar");
    const { id, name: currentName, suspendedAt } = await findOrganization(tx, organizationId);

    const members = await tx
      .select({
        id: authUser.id,
        name: authUser.name,
        email: authUser.email,
        blockedAt: authUser.blockedAt,
        canSeePayments: organizationMember.canSeePayments,
      })
      .from(organizationMember)
      .innerJoin(authUser, eq(authUser.id, organizationMember.userId))
      .where(eq(organizationMember.organizationId, id))
      .orderBy(asc(authUser.name), asc(authUser.id));

    const invitations = await tx
      .select({ id: invitation.id, name: invitation.name, email: invitation.email, expiresAt: invitation.expiresAt })
      .from(invitation)
      .where(
        and(
          eq(invitation.organizationId, id),
          isNull(invitation.acceptedAt),
          isNull(invitation.revokedAt),
          gt(invitation.expiresAt, sql`now()`),
        ),
      )
      .orderBy(asc(invitation.createdAt));

    const projects = await tx
      .select({ id: clientProject.id, name: clientProject.name, visibleAt: clientProject.visibleAt })
      .from(clientProject)
      .where(eq(clientProject.organizationId, id))
      .orderBy(asc(clientProject.name), asc(clientProject.id));
    const assigned =
      projects.length > 0
        ? await tx
            .select({ projectId: projectAssignment.projectId, userId: projectAssignment.userId })
            .from(projectAssignment)
            .where(inArray(projectAssignment.projectId, projects.map((project) => project.id)))
        : [];

    // También los que perdieron el rol, para poder quitarlos.
    const assignedIds = new Set(assigned.map((row) => row.userId));
    const people = await tx
      .select({ id: authUser.id, name: authUser.name, blockedAt: authUser.blockedAt, role: userRole.role })
      .from(authUser)
      .leftJoin(userRole, and(eq(userRole.userId, authUser.id), eq(userRole.role, "gestor_proyectos")))
      .orderBy(asc(authUser.name), asc(authUser.id));
    const managers = people
      .map(({ role, blockedAt, ...person }) => ({ ...person, active: role !== null && blockedAt === null }))
      .filter((person) => person.active || assignedIds.has(person.id));

    return {
      id,
      name: currentName,
      permanentManagerId: await permanentManagerId(tx),
      suspended: suspendedAt !== null,
      members: members.map(({ blockedAt, ...member }) => ({ ...member, blocked: blockedAt !== null })),
      invitations,
      managers,
      projects: projects.map(({ visibleAt, ...project }) => ({
        ...project,
        visible: visibleAt !== null,
        managerIds: assigned.filter((row) => row.projectId === project.id).map((row) => row.userId),
      })),
    };
  });
}

/* ---------- Empresas ---------- */

/** Se compara aquí porque, según su configuración, la base no reconoce las mayúsculas con tilde. */
const nameKey = (value: string) => value.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

export async function createOrganization(actor: Actor, input: string) {
  const value = organizationName.parse(input);
  return manage(actor, async (tx) => {
    const names = await tx.select({ name: organization.name }).from(organization);
    if (names.some((row) => nameKey(row.name) === nameKey(value))) {
      throw new ServiceError("conflicto", "Ya hay una empresa con ese nombre.");
    }
    const [created] = await tx
      .insert(organization)
      .values({ name: value })
      .onConflictDoNothing()
      .returning({ id: organization.id });
    if (!created) throw new ServiceError("conflicto", "Ya hay una empresa con ese nombre.");
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "empresa.creada",
      entityType: "empresa",
      entityId: created.id,
      details: { nombre: value },
    });
    return created;
  });
}

/** Cambia el nombre que ven el equipo y los clientes. Los proyectos y las personas no cambian. */
export async function renameOrganization(actor: Actor, organizationId: string, input: string) {
  const value = organizationName.parse(input);
  await manage(actor, async (tx) => {
    const current = await findOrganization(tx, organizationId);
    if (current.name === value) return;
    const names = await tx.select({ id: organization.id, name: organization.name }).from(organization);
    if (names.some((row) => row.id !== current.id && nameKey(row.name) === nameKey(value))) {
      throw new ServiceError("conflicto", "Ya hay una empresa con ese nombre.");
    }
    await tx.update(organization).set({ name: value }).where(eq(organization.id, current.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "empresa.renombrada",
      entityType: "empresa",
      entityId: current.id,
      details: { anterior: current.name, nuevo: value },
    });
  });
}

/** Al suspenderla, sus usuarios dejan de ver los proyectos de inmediato. No borra nada. */
export async function setOrganizationSuspended(actor: Actor, organizationId: string, suspended: boolean) {
  await manage(actor, async (tx) => {
    const current = await findOrganization(tx, organizationId);
    if ((current.suspendedAt !== null) === suspended) return;
    await tx
      .update(organization)
      .set({ suspendedAt: suspended ? sql`now()` : null })
      .where(eq(organization.id, current.id));
    await recordAudit(tx, {
      actorId: actor.userId,
      action: suspended ? "empresa.suspendida" : "empresa.reactivada",
      entityType: "empresa",
      entityId: current.id,
    });
  });
}

/* ---------- Usuarios de la empresa ---------- */

/**
 * Da acceso a una persona. Si ya tiene cuenta, la agrega de inmediato; si no, le
 * envía una invitación. Devuelve lo que hizo.
 */
export async function addMember(actor: Actor, organizationId: string, input: z.input<typeof memberSchema>) {
  const data = memberSchema.parse(input);
  const created = await manage(actor, async (tx) => {
    const { id } = await findOrganization(tx, organizationId);
    const [user] = await tx
      .select({ id: authUser.id, blockedAt: authUser.blockedAt })
      .from(authUser)
      .where(eq(authUser.email, data.email));
    if (!user) {
      return createInvitation(tx, { ...data, roles: ["cliente"], organizationId: id }, actor.userId);
    }
    if (user.id === actor.userId) {
      throw new ServiceError("sin_permiso", "No puede cambiar su propio acceso. Pídaselo a otro administrador.");
    }
    if (user.blockedAt) throw new ServiceError("conflicto", "Esa cuenta está bloqueada.");

    const [added] = await tx
      .insert(organizationMember)
      .values({ organizationId: id, userId: user.id })
      .onConflictDoNothing()
      .returning({ userId: organizationMember.userId });
    if (!added) throw new ServiceError("conflicto", "Esa persona ya está en la empresa.");
    await tx.insert(userRole).values({ userId: user.id, role: "cliente" }).onConflictDoNothing();
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "empresa.usuario_agregado",
      entityType: "empresa",
      entityId: id,
      details: { usuario: user.id },
    });
    return undefined;
  });

  if (!created) return { invited: false };
  await deliverOrCancel(created);
  return { invited: true };
}

/** Quita a una persona de la empresa. Su cuenta sigue, pero deja de ver estos proyectos. */
export async function removeMember(actor: Actor, organizationId: string, userId: string) {
  await manage(actor, async (tx) => {
    const { id } = await findOrganization(tx, organizationId);
    const [removed] = await tx
      .delete(organizationMember)
      .where(and(eq(organizationMember.organizationId, id), eq(organizationMember.userId, userId)))
      .returning({ userId: organizationMember.userId });
    if (!removed) throw new ServiceError("no_encontrado", "Esa persona no está en la empresa.");

    // Sin empresas, ya no necesita el rol.
    const [other] = await tx
      .select({ id: organizationMember.organizationId })
      .from(organizationMember)
      .where(eq(organizationMember.userId, userId))
      .limit(1);
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "empresa.usuario_quitado",
      entityType: "empresa",
      entityId: id,
      details: { usuario: userId },
    });
    if (!other) await dropClient(tx, actor.userId, userId);
  });
}

/** La empresa decide quién de sus personas ve los pagos. */
export async function setMemberPayments(actor: Actor, organizationId: string, userId: string, allowed: boolean) {
  await manage(actor, async (tx) => {
    const { id } = await findOrganization(tx, organizationId);
    const [changed] = await tx
      .update(organizationMember)
      .set({ canSeePayments: allowed === true })
      .where(and(eq(organizationMember.organizationId, id), eq(organizationMember.userId, userId)))
      .returning({ userId: organizationMember.userId });
    if (!changed) throw new ServiceError("no_encontrado", "Esa persona no está en la empresa.");
    await recordAudit(tx, {
      actorId: actor.userId,
      action: allowed ? "empresa.pagos_permitidos" : "empresa.pagos_retirados",
      entityType: "empresa",
      entityId: id,
      details: { usuario: userId },
    });
  });
}

/** Anula una invitación pendiente de esta empresa. */
export async function revokeClientInvitation(actor: Actor, organizationId: string, invitationId: string) {
  await manage(actor, async (tx) => {
    const { id } = await findOrganization(tx, organizationId);
    const [revoked] = await tx
      .update(invitation)
      .set({ revokedAt: sql`now()` })
      .where(
        and(
          eq(invitation.id, requireId(invitationId)),
          eq(invitation.organizationId, id),
          isNull(invitation.acceptedAt),
          isNull(invitation.revokedAt),
        ),
      )
      .returning({ id: invitation.id });
    if (!revoked) throw new ServiceError("no_encontrado", "La invitación ya se usó o se anuló.");
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "invitacion.anulada",
      entityType: "invitacion",
      entityId: revoked.id,
    });
  });
}

/* ---------- Proyectos y gestores ---------- */

/** Crea el proyecto en una empresa (ver insertProject). */
export async function createClientProject(actor: Actor, organizationId: string, input: string) {
  const value = projectName.parse(input);
  return manage(actor, async (tx) => {
    const { id } = await findOrganization(tx, organizationId);
    return insertProject(tx, actor, id, value);
  });
}

/**
 * Crea un proyecto solo con su nombre. Su «cliente» (el grupo de personas que lo
 * ven) se crea con el mismo nombre; si ya existe, se agrega un número.
 */
export async function createProject(actor: Actor, input: string) {
  const value = projectName.parse(input);
  return manage(actor, async (tx) => {
    const taken = new Set((await tx.select({ name: organization.name }).from(organization)).map((row) => nameKey(row.name)));
    let clientName = value;
    for (let n = 2; taken.has(nameKey(clientName)); n += 1) clientName = `${value} (${n})`;
    const [created] = await tx.insert(organization).values({ name: clientName }).returning({ id: organization.id });
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "empresa.creada",
      entityType: "empresa",
      entityId: created.id,
      details: { nombre: clientName },
    });
    const project = await insertProject(tx, actor, created.id, value);
    return { organizationId: created.id, projectId: project.id };
  });
}

/** Todos los proyectos de clientes, para quien administra los accesos. */
export async function listAllClientProjects(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "clientes.gestionar");
    const rows = await tx
      .select({
        id: clientProject.id,
        name: clientProject.name,
        organizationId: organization.id,
        suspendedAt: organization.suspendedAt,
        members: sql<number>`(select count(*)::int from ${organizationMember} m where m.organization_id = ${organization}.id)`,
        assigned: sql<boolean>`exists (select 1 from ${projectAssignment} a where a.project_id = ${clientProject}.id and a.user_id = ${actor.userId})`,
      })
      .from(clientProject)
      .innerJoin(organization, eq(organization.id, clientProject.organizationId))
      .orderBy(asc(sql`lower(${clientProject.name})`), asc(clientProject.id));
    return rows.map(({ suspendedAt, ...row }) => ({ ...row, suspended: suspendedAt !== null }));
  });
}

/** Quién ve un proyecto: sus usuarios, invitaciones y gestores. */
export async function getProjectAccess(actor: Actor, projectId: string) {
  const [project] = await getDb().transaction(async (tx) => {
    await authorize(tx, actor, "clientes.gestionar");
    return tx
      .select({ id: clientProject.id, name: clientProject.name, organizationId: clientProject.organizationId })
      .from(clientProject)
      .where(eq(clientProject.id, requireId(projectId)));
  });
  if (!project) throw missing();
  const client = await getOrganization(actor, project.organizationId);
  return { ...client, project: client.projects.find((item) => item.id === project.id)! };
}

/** Proyecto nuevo: visible, con la cuenta principal asignada, las etapas iniciales y sin pesos. */
async function insertProject(tx: Executor, actor: Actor, id: string, value: string) {
  const [created] = await tx
    .insert(clientProject)
    .values({
      organizationId: id,
      name: value,
      schemaVersion: PORTAL_SCHEMA_VERSION,
      data: emptyValues(projectInfoFields),
      // El cliente lo ve desde el principio; cada documento o registro sigue empezando oculto.
      visibleAt: sql`now()`,
      // El cronograma también se ve siempre (pedido del usuario).
      scheduleVisibleAt: sql`now()`,
    })
    .returning({ id: clientProject.id });
  const permanent = await permanentManagerId(tx);
  if (permanent) await tx.insert(projectAssignment).values({ projectId: created.id, userId: permanent });
  // Empieza con las fases y actividades de la plantilla de construcción, sin fechas.
  await tx.insert(projectStage).values(
    templateWithoutDates().map(({ phase, name, responsible, weight }, position) => ({
      projectId: created.id,
      position,
      phase,
      name,
      responsible,
      weight,
    })),
  );
  await recordAudit(tx, {
    actorId: actor.userId,
    action: "proyecto_privado.creado",
    entityType: "proyecto_privado",
    entityId: created.id,
    details: { nombre: value, empresa: id },
  });
  return created;
}

/**
 * Cambia el nombre de un proyecto desde la ficha de la empresa. Sube la versión:
 * si un gestor tenía abiertos los datos, al guardar se le avisa en lugar de
 * devolver el nombre anterior.
 */
export async function renameClientProject(actor: Actor, projectId: string, input: string) {
  const value = projectName.parse(input);
  await manage(actor, async (tx) => {
    const [current] = await tx
      .select({ id: clientProject.id, name: clientProject.name, organizationId: clientProject.organizationId })
      .from(clientProject)
      .where(eq(clientProject.id, requireId(projectId)))
      .for("update");
    if (!current) throw missing();
    if (current.name === value) return;
    await tx
      .update(clientProject)
      .set({ name: value, version: sql`${clientProject.version} + 1`, updatedAt: sql`now()` })
      .where(eq(clientProject.id, current.id));
    // Si el cliente solo tiene este proyecto, su nombre sigue al del proyecto (lo ve en su portal).
    const [{ total }] = await tx
      .select({ total: sql<number>`count(*)::int` })
      .from(clientProject)
      .where(eq(clientProject.organizationId, current.organizationId));
    if (total === 1) {
      const others = await tx
        .select({ id: organization.id, name: organization.name })
        .from(organization);
      if (!others.some((row) => row.id !== current.organizationId && nameKey(row.name) === nameKey(value))) {
        await tx.update(organization).set({ name: value }).where(eq(organization.id, current.organizationId));
      }
    }
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "proyecto_privado.renombrado",
      entityType: "proyecto_privado",
      entityId: current.id,
      details: { anterior: current.name, nuevo: value, empresa: current.organizationId },
    });
  });
}

/** Asigna o quita a un gestor. Al quitarlo, pierde el acceso de inmediato. */
export async function setProjectManager(actor: Actor, projectId: string, userId: string, assigned: boolean) {
  await manage(actor, async (tx) => {
    const id = requireId(projectId);
    const [project] = await tx.select({ id: clientProject.id }).from(clientProject).where(eq(clientProject.id, id));
    if (!project) throw missing();
    if (!assigned && userId === (await permanentManagerId(tx))) {
      throw new ServiceError("conflicto", "La cuenta principal siempre queda asignada a los proyectos.");
    }

    if (assigned) {
      const [manager] = await tx
        .select({ id: authUser.id })
        .from(authUser)
        .innerJoin(userRole, eq(userRole.userId, authUser.id))
        .where(and(eq(authUser.id, userId), eq(userRole.role, "gestor_proyectos"), isNull(authUser.blockedAt)));
      if (!manager) {
        throw new ServiceError("datos_invalidos", "Esa persona no está activa o no es gestora de proyectos.");
      }
    }
    const changed = assigned
      ? await tx
          .insert(projectAssignment)
          .values({ projectId: id, userId })
          .onConflictDoNothing()
          .returning({ userId: projectAssignment.userId })
      : await tx
          .delete(projectAssignment)
          .where(and(eq(projectAssignment.projectId, id), eq(projectAssignment.userId, userId)))
          .returning({ userId: projectAssignment.userId });
    if (changed.length === 0) return;
    await recordAudit(tx, {
      actorId: actor.userId,
      action: assigned ? "proyecto_privado.gestor_asignado" : "proyecto_privado.gestor_quitado",
      entityType: "proyecto_privado",
      entityId: id,
      details: { usuario: userId },
    });
  });
}

/* ---------- Eliminar ---------- */

/** Borra una empresa sin proyectos. Quien se queda sin empresas deja de ser cliente. */
async function removeOrganization(tx: Executor, actorId: string, organizationId: string) {
  const members = await tx
    .select({ userId: organizationMember.userId })
    .from(organizationMember)
    .where(eq(organizationMember.organizationId, organizationId));
  await tx.execute(sql`select delete_organization(${organizationId})`);
  for (const { userId } of members) {
    const [other] = await tx
      .select({ id: organizationMember.organizationId })
      .from(organizationMember)
      .where(eq(organizationMember.userId, userId))
      .limit(1);
    if (!other) await dropClient(tx, actorId, userId);
  }
}

/**
 * Sin proyectos, una persona deja de ser cliente. Si no tiene otro rol (del
 * equipo o de referidos), su cuenta se elimina (pedido del usuario).
 */
async function dropClient(tx: Executor, actorId: string, userId: string) {
  await tx.delete(userRole).where(and(eq(userRole.userId, userId), eq(userRole.role, "cliente")));
  await eraseIfRoleless(tx, actorId, userId, "se quedó sin proyectos ni roles");
}

/**
 * Elimina un proyecto con todo lo suyo: etapas, registros, documentos, soporte y
 * generación. No se puede si tiene pagos, que nunca se borran. La auditoría
 * conserva que existió.
 */
export async function deleteClientProject(actor: Actor, projectId: string) {
  // Sin confirmar la identidad otra vez (pedido del usuario): el ingreso al panel ya pidió el código.
  const files = await getDb().transaction(async (tx) => {
    await lockUserManagement(tx);
    await authorize(tx, actor, "clientes.gestionar");
    const [project] = await tx
      .select({ id: clientProject.id, name: clientProject.name, organizationId: clientProject.organizationId })
      .from(clientProject)
      .where(eq(clientProject.id, requireId(projectId)))
      .for("update");
    if (!project) throw missing();
    const [payment] = await tx
      .select({ id: paymentEntry.id })
      .from(paymentEntry)
      .where(eq(paymentEntry.projectId, project.id))
      .limit(1);
    if (payment) {
      throw new ServiceError(
        "conflicto",
        "Este proyecto tiene pagos registrados y los pagos no se borran. Puede ocultarlo para que el cliente no lo vea.",
      );
    }
    const { rows } = await tx.execute<{ file_storage: "local" | "blob"; file_key: string }>(
      sql`select file_storage, file_key from delete_client_project(${project.id})`,
    );
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "proyecto_privado.eliminado",
      entityType: "proyecto_privado",
      entityId: project.id,
      details: { nombre: project.name, empresa: project.organizationId, archivos: rows.length },
    });
    // Sin proyectos, el cliente ya no sirve: se borra con sus invitaciones (las cuentas quedan).
    const [rest] = await tx
      .select({ id: clientProject.id })
      .from(clientProject)
      .where(eq(clientProject.organizationId, project.organizationId))
      .limit(1);
    if (!rest) {
      await removeOrganization(tx, actor.userId, project.organizationId);
      await recordAudit(tx, {
        actorId: actor.userId,
        action: "empresa.eliminada",
        entityType: "empresa",
        entityId: project.organizationId,
        details: { motivo: "se eliminó su último proyecto" },
      });
    }
    return rows;
  });
  // Después de confirmar: si algo falla aquí, el proyecto ya no existe y el archivo queda sin uso.
  const results = await Promise.allSettled(files.map((file) => removePrivateFile(file.file_storage, file.file_key)));
  const failed = results.filter((result) => result.status === "rejected").length;
  if (failed > 0) console.error(`No se pudieron borrar ${failed} archivos del proyecto eliminado.`);
}

/** Elimina una empresa sin proyectos. Sus usuarios conservan la cuenta, pero sin esta empresa. */
export async function deleteOrganization(actor: Actor, organizationId: string) {
  await manage(actor, async (tx) => {
    const { id, name: currentName } = await findOrganization(tx, organizationId);
    const [project] = await tx
      .select({ id: clientProject.id })
      .from(clientProject)
      .where(eq(clientProject.organizationId, id))
      .limit(1);
    if (project) throw new ServiceError("conflicto", "Primero elimine los proyectos de esta empresa.");
    await removeOrganization(tx, actor.userId, id);
    await recordAudit(tx, {
      actorId: actor.userId,
      action: "empresa.eliminada",
      entityType: "empresa",
      entityId: id,
      details: { nombre: currentName },
    });
  });
}
