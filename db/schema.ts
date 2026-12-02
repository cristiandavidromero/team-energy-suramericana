import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

import { contentTypes } from "../lib/cms/type-names";
import {
  caseCategories,
  caseEventKinds,
  casePriorities,
  caseStatuses,
  fileStatuses,
  paymentKinds,
  recordKinds,
} from "../lib/portal/kinds";
import { roleNames } from "../lib/roles";

// Tablas de la plataforma. Después de un cambio: `npm run db:generate`, revise el SQL y `npm run db:migrate`.
// Los permisos del usuario de la aplicación se dan tabla por tabla en drizzle/*_permisos.sql.

const moment = (name: string) => timestamp(name, { withTimezone: true });

/* ---------- Better Auth 1.7 (columnas de su código; sus nombres en TypeScript no se cambian) ---------- */

export const authUser = pgTable(
  "auth_user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    /** Si tiene fecha, la persona no puede entrar. Las cuentas no se borran. */
    blockedAt: moment("blocked_at"),
  },
  (t) => [check("auth_user_email_lower", sql`${t.email} = lower(${t.email})`)],
);

export const authSession = pgTable(
  "auth_session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    expiresAt: moment("expires_at").notNull(),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    /** Esta sesión pasó por el segundo factor. Sin esta marca no se entra a /admin. */
    twoFactorAt: moment("two_factor_at"),
    /** Última vez que se confirmó la identidad para una acción delicada. */
    confirmedAt: moment("confirmed_at"),
  },
  (t) => [index("auth_session_user_idx").on(t.userId)],
);

export const authAccount = pgTable(
  "auth_account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: moment("access_token_expires_at"),
    refreshTokenExpiresAt: moment("refresh_token_expires_at"),
    scope: text("scope"),
    /** Hash de la contraseña. */
    password: text("password"),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("auth_account_user_idx").on(t.userId),
    uniqueIndex("auth_account_provider_idx").on(t.providerId, t.accountId),
  ],
);

export const authVerification = pgTable(
  "auth_verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: moment("expires_at").notNull(),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [index("auth_verification_identifier_idx").on(t.identifier)],
);

export const authTwoFactor = pgTable(
  "auth_two_factor",
  {
    id: text("id").primaryKey(),
    /** Cifrados por Better Auth. */
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    verified: boolean("verified").notNull().default(true),
    failedVerificationCount: integer("failed_verification_count").notNull().default(0),
    lockedUntil: moment("locked_until"),
  },
  (t) => [uniqueIndex("auth_two_factor_user_idx").on(t.userId)],
);

export const authRateLimit = pgTable("auth_rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- Acceso ---------- */

export const roleEnum = pgEnum("role_name", roleNames);

export const userRole = pgTable(
  "user_role",
  {
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    role: roleEnum("role").notNull(),
    assignedAt: moment("assigned_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.role] })],
);

export const invitation = pgTable(
  "invitation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    roles: roleEnum("roles").array().notNull(),
    /** Solo en las invitaciones de clientes: la empresa a la que entra la persona. */
    organizationId: uuid("organization_id").references((): AnyPgColumn => organization.id, { onDelete: "restrict" }),
    /** Solo se guarda el hash: con la base no se puede reconstruir el enlace. */
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: moment("expires_at").notNull(),
    /** Vacío en la invitación del primer administrador. */
    invitedBy: text("invited_by").references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
    acceptedAt: moment("accepted_at"),
    revokedAt: moment("revoked_at"),
  },
  (t) => [
    // Una sola invitación pendiente por correo.
    uniqueIndex("invitation_pending_email_idx")
      .on(t.email)
      .where(sql`${t.acceptedAt} is null and ${t.revokedAt} is null`),
    check("invitation_email_lower", sql`${t.email} = lower(${t.email})`),
    check("invitation_roles_not_empty", sql`cardinality(${t.roles}) > 0`),
    // Una invitación es del equipo o de un cliente, nunca de los dos.
    check(
      "invitation_client_organization",
      sql`(${t.organizationId} is not null) = ('cliente' = any(${t.roles})) and (${t.organizationId} is null or cardinality(${t.roles}) = 1)`,
    ),
  ],
);

/* ---------- Auditoría (solo se puede agregar) ---------- */

export const auditEvent = pgTable(
  "audit_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    occurredAt: moment("occurred_at").notNull().defaultNow(),
    /** Sin relación a propósito: el registro no depende de la cuenta. Vacío si actuó el sistema. */
    actorId: text("actor_id"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    /** Qué cambió. Nunca contraseñas, códigos, enlaces ni contenido de documentos. */
    details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [
    index("audit_event_entity_idx").on(t.entityType, t.entityId),
    index("audit_event_actor_idx").on(t.actorId),
  ],
);

/* ---------- Contenido (CMS) ---------- */

/** Cada fase agrega sus tipos. */
export const contentTypeEnum = pgEnum("content_type", contentTypes);

/**
 * Un contenido del sitio. Sus datos están en las revisiones; aquí solo se
 * indica cuál es el borrador y cuál está publicada. La migración de permisos
 * impide usar una revisión de otro contenido.
 */
export const contentEntry = pgTable(
  "content_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: contentTypeEnum("type").notNull(),
    /** Dirección publicada. Vacía si nunca se ha publicado. */
    slug: text("slug"),
    /** Orden en el sitio. */
    position: integer("position").notNull(),
    draftRevisionId: uuid("draft_revision_id"),
    /** Revisión enviada a revisión. Si el borrador cambia, hay que enviarlo de nuevo. */
    submittedRevisionId: uuid("submitted_revision_id"),
    publishedRevisionId: uuid("published_revision_id"),
    publishedAt: moment("published_at"),
    /** Si tiene fecha, no aparece en el sitio aunque tenga una revisión publicada. */
    hiddenAt: moment("hidden_at"),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("content_entry_slug_idx").on(t.type, t.slug),
    index("content_entry_position_idx").on(t.type, t.position),
    check("content_entry_published_slug", sql`${t.publishedRevisionId} is null or ${t.slug} is not null`),
  ],
);

/** Versión guardada de un contenido. No se cambia ni se borra. */
export const contentRevision = pgTable(
  "content_revision",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => contentEntry.id, { onDelete: "restrict" }),
    /** 1, 2, 3… dentro de cada contenido. */
    number: integer("number").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    data: jsonb("data").$type<unknown>().notNull(),
    /** Vacío en el contenido importado. */
    authorId: text("author_id").references(() => authUser.id, { onDelete: "restrict" }),
    /** Número de la revisión que se restauró, si corresponde. */
    restoredFrom: integer("restored_from"),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    // Dos guardados simultáneos no pueden crear el mismo número.
    uniqueIndex("content_revision_number_idx").on(t.entryId, t.number),
    // Permite comprobar que una revisión es de su contenido.
    uniqueIndex("content_revision_entry_idx").on(t.entryId, t.id),
  ],
);

/** Direcciones anteriores de un contenido, para redirigir a la actual. */
export const contentRedirect = pgTable(
  "content_redirect",
  {
    type: contentTypeEnum("type").notNull(),
    slug: text("slug").notNull(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => contentEntry.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.type, t.slug] }), index("content_redirect_entry_idx").on(t.entryId)],
);

/* ---------- Archivos públicos del sitio ---------- */

export const mediaKindEnum = pgEnum("media_kind", ["imagen", "video"]);

/** `repositorio`: en public/media; `local`: solo desarrollo; `blob`: almacén público de Vercel. */
export const mediaStorageEnum = pgEnum("media_storage", ["repositorio", "local", "blob"]);

/** Foto o video ya revisado y optimizado. Los documentos de clientes no van aquí (fase 4). */
export const mediaAsset = pgTable(
  "media_asset",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    kind: mediaKindEnum("kind").notNull(),
    storage: mediaStorageEnum("storage").notNull(),
    /** Nombre para encontrarlo en la biblioteca. */
    name: text("name").notNull(),
    /** Dirección pública. En los videos, la versión grande. */
    url: text("url").notNull().unique(),
    /** Solo videos: versión para celular y portada. */
    smallUrl: text("small_url"),
    posterUrl: text("poster_url"),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    blurDataUrl: text("blur_data_url").notNull(),
    defaultAlt: text("default_alt").notNull().default(""),
    /** Huella del contenido, para no subir dos veces el mismo archivo. */
    sha256: text("sha256").notNull().unique(),
    bytes: integer("bytes").notNull(),
    /** Vacío en los archivos importados. */
    uploadedBy: text("uploaded_by").references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
    /** Ya no se ofrece para contenido nuevo, pero sigue disponible donde se usa. */
    archivedAt: moment("archived_at"),
  },
  (t) => [
    check("media_asset_size", sql`${t.width} > 0 and ${t.height} > 0 and ${t.bytes} > 0`),
    check("media_asset_video_poster", sql`${t.kind} <> 'video' or ${t.posterUrl} is not null`),
  ],
);

/** Archivos de cada revisión, también de las anteriores: protege los que están en uso. */
export const contentRevisionMedia = pgTable(
  "content_revision_media",
  {
    revisionId: uuid("revision_id")
      .notNull()
      .references(() => contentRevision.id, { onDelete: "restrict" }),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => mediaAsset.id, { onDelete: "restrict" }),
  },
  (t) => [
    primaryKey({ columns: [t.revisionId, t.assetId] }),
    index("content_revision_media_asset_idx").on(t.assetId),
  ],
);

/* ---------- Portal de clientes ---------- */

// Los datos de cada cliente quedan separados: todo depende de un proyecto, y el
// proyecto, de una sola empresa. Las relaciones compuestas (project_id + id)
// impiden mezclar proyectos. Los permisos de drizzle/*_permisos_portal.sql no
// dejan cambiar el dueño de un registro.

export const organization = pgTable(
  "organization",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    createdAt: moment("created_at").notNull().defaultNow(),
    /** Con fecha, sus usuarios no pueden ver nada. No se borra. */
    suspendedAt: moment("suspended_at"),
  },
  (t) => [uniqueIndex("organization_name_idx").on(sql`lower(${t.name})`)],
);

export const organizationMember = pgTable(
  "organization_member",
  {
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    addedAt: moment("added_at").notNull().defaultNow(),
    /** La empresa decide quién ve los pagos. Empieza sin permiso. */
    canSeePayments: boolean("can_see_payments").notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.organizationId, t.userId] }),
    index("organization_member_user_idx").on(t.userId),
  ],
);

/** Proyecto privado de un cliente. No tiene relación con el portafolio público. */
export const clientProject = pgTable(
  "client_project",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    data: jsonb("data").$type<unknown>().notNull(),
    /** Cambia con cada guardado de los datos o las etapas, para no pisar el cambio de otra persona. */
    version: integer("version").notNull().default(1),
    /** Vacío: el cliente no ve el proyecto. */
    visibleAt: moment("visible_at"),
    /** Vacío: el cliente no ve las etapas ni el avance. */
    scheduleVisibleAt: moment("schedule_visible_at"),
    /** Vacío: nadie de la empresa ve los pagos. */
    paymentsVisibleAt: moment("payments_visible_at"),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [index("client_project_organization_idx").on(t.organizationId)],
);

/** Gestores que pueden trabajar en cada proyecto. También necesitan el rol. */
export const projectAssignment = pgTable(
  "project_assignment",
  {
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    assignedAt: moment("assigned_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.projectId, t.userId] }), index("project_assignment_user_idx").on(t.userId)],
);

export const projectStage = pgTable(
  "project_stage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    /** Porcentaje del proyecto. Para mostrar el avance, deben sumar 100. */
    weight: integer("weight").notNull().default(0),
    progress: integer("progress").notNull().default(0),
    plannedStart: date("planned_start", { mode: "string" }),
    plannedEnd: date("planned_end", { mode: "string" }),
    actualStart: date("actual_start", { mode: "string" }),
    actualEnd: date("actual_end", { mode: "string" }),
  },
  (t) => [
    unique("project_stage_project_key").on(t.projectId, t.id),
    check("project_stage_weight", sql`${t.weight} between 0 and 100`),
    check("project_stage_progress", sql`${t.progress} between 0 and 100`),
    check("project_stage_finished", sql`(${t.progress} = 100) = (${t.actualEnd} is not null)`),
  ],
);

export const recordKindEnum = pgEnum("project_record_kind", recordKinds);

/** Documento, trámite, certificación, equipo, garantía o foto de un proyecto privado. */
export const projectRecord = pgTable(
  "project_record",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    kind: recordKindEnum("kind").notNull(),
    schemaVersion: integer("schema_version").notNull(),
    data: jsonb("data").$type<unknown>().notNull(),
    /** Solo en las fotos, y siempre del mismo proyecto. */
    stageId: uuid("stage_id"),
    version: integer("version").notNull().default(1),
    /** Lo nuevo empieza oculto. */
    visibleAt: moment("visible_at"),
    /** Se archiva, no se borra. */
    archivedAt: moment("archived_at"),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    unique("project_record_project_key").on(t.projectId, t.id),
    index("project_record_kind_idx").on(t.projectId, t.kind),
    foreignKey({
      name: "project_record_stage_fk",
      columns: [t.projectId, t.stageId],
      foreignColumns: [projectStage.projectId, projectStage.id],
    }),
    check("project_record_photo_stage", sql`${t.stageId} is null or ${t.kind} = 'foto'`),
    check("project_record_archived_hidden", sql`${t.archivedAt} is null or ${t.visibleAt} is null`),
  ],
);

export const fileStatusEnum = pgEnum("project_file_status", fileStatuses);
/** `local`: solo desarrollo; `blob`: almacén privado de Vercel. */
export const privateStorageEnum = pgEnum("private_storage", ["local", "blob"]);

/** Versión de un archivo privado. Las anteriores se conservan. */
export const projectFile = pgTable(
  "project_file",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull(),
    recordId: uuid("record_id").notNull(),
    /** 1, 2, 3… dentro de cada registro. */
    number: integer("number").notNull(),
    /** Nombre para descargarlo, ya limpio. */
    name: text("name").notNull(),
    contentType: text("content_type").notNull(),
    bytes: integer("bytes").notNull(),
    sha256: text("sha256").notNull(),
    storage: privateStorageEnum("storage").notNull(),
    /** Identificador al azar en el almacén. Nunca se muestra. */
    storageKey: text("storage_key").notNull().unique(),
    status: fileStatusEnum("status").notNull().default("cuarentena"),
    /** Lo nuevo empieza oculto, aunque el registro sea visible. */
    visibleAt: moment("visible_at"),
    uploadedBy: text("uploaded_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("project_file_project_key").on(t.projectId, t.id),
    uniqueIndex("project_file_number_idx").on(t.recordId, t.number),
    foreignKey({
      name: "project_file_record_fk",
      columns: [t.projectId, t.recordId],
      foreignColumns: [projectRecord.projectId, projectRecord.id],
    }),
    check("project_file_visible_available", sql`${t.visibleAt} is null or ${t.status} = 'disponible'`),
    check("project_file_size", sql`${t.bytes} > 0`),
  ],
);

/** Quién recibió cada archivo privado y cuándo. Solo se puede agregar. */
export const projectFileAccess = pgTable(
  "project_file_access",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    occurredAt: moment("occurred_at").notNull().defaultNow(),
    projectId: uuid("project_id").notNull(),
    fileId: uuid("file_id").notNull(),
    /** Sin relación a propósito: el registro no depende de la cuenta. */
    userId: text("user_id").notNull(),
  },
  (t) => [
    index("project_file_access_file_idx").on(t.fileId),
    foreignKey({
      name: "project_file_access_file_fk",
      columns: [t.projectId, t.fileId],
      foreignColumns: [projectFile.projectId, projectFile.id],
    }),
  ],
);

/* ---------- Pagos ---------- */

export const paymentKindEnum = pgEnum("payment_kind", paymentKinds);

/**
 * Movimientos de pagos de un proyecto, en pesos enteros. No se cambian ni se
 * borran: un error se corrige con un movimiento que lo anula. La fuente oficial
 * es la contabilidad de la empresa (D12).
 */
export const paymentEntry = pgTable(
  "payment_entry",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    kind: paymentKindEnum("kind").notNull(),
    amount: bigint("amount", { mode: "number" }).notNull(),
    occurredOn: date("occurred_on", { mode: "string" }).notNull(),
    concept: text("concept").notNull(),
    /** Número de la factura o del recibo en la contabilidad. */
    reference: text("reference"),
    /** Movimiento que este anula, del mismo proyecto. Cada uno se anula una sola vez. */
    reversesId: uuid("reverses_id").unique(),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("payment_entry_project_key").on(t.projectId, t.id),
    index("payment_entry_project_idx").on(t.projectId, t.occurredOn),
    foreignKey({
      name: "payment_entry_reverses_fk",
      columns: [t.projectId, t.reversesId],
      foreignColumns: [t.projectId, t.id],
    }),
    check("payment_entry_amount", sql`${t.amount} <> 0`),
    // Solo una anulación puede tener un valor acordado o un pago negativo.
    check("payment_entry_sign", sql`${t.kind} = 'ajuste' or ${t.reversesId} is not null or ${t.amount} > 0`),
  ],
);

/* ---------- Soporte ---------- */

export const caseCategoryEnum = pgEnum("support_case_category", caseCategories);
export const casePriorityEnum = pgEnum("support_case_priority", casePriorities);
export const caseStatusEnum = pgEnum("support_case_status", caseStatuses);
export const caseEventKindEnum = pgEnum("support_event_kind", caseEventKinds);

/** Caso de soporte de un cliente, siempre sobre uno de sus proyectos. */
export const supportCase = pgTable(
  "support_case",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Número para hablar del caso. */
    number: integer("number").notNull().unique().generatedAlwaysAsIdentity(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    title: text("title").notNull(),
    category: caseCategoryEnum("category").notNull(),
    priority: casePriorityEnum("priority").notNull().default("media"),
    status: caseStatusEnum("status").notNull().default("abierto"),
    assigneeId: text("assignee_id").references(() => authUser.id, { onDelete: "restrict" }),
    version: integer("version").notNull().default(1),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    unique("support_case_project_key").on(t.projectId, t.id),
    index("support_case_status_idx").on(t.status, t.updatedAt),
    index("support_case_assignee_idx").on(t.assigneeId),
  ],
);

/** Historial de un caso: mensajes, notas internas y cambios. Solo se puede agregar. */
export const supportEvent = pgTable(
  "support_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    projectId: uuid("project_id").notNull(),
    caseId: uuid("case_id").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    kind: caseEventKindEnum("kind").notNull(),
    /** Texto del mensaje o de la nota. */
    body: text("body"),
    /** Valor nuevo de un cambio: estado, prioridad o persona asignada. */
    value: text("value"),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("support_event_case_idx").on(t.caseId, t.id),
    foreignKey({
      name: "support_event_case_fk",
      columns: [t.projectId, t.caseId],
      foreignColumns: [supportCase.projectId, supportCase.id],
    }),
    check(
      "support_event_content",
      sql`(${t.kind} in ('mensaje', 'nota_interna')) = (${t.body} is not null and ${t.value} is null)`,
    ),
  ],
);

/* ---------- Límite de intentos (formularios y acceso) ---------- */

export const rateCounter = pgTable(
  "rate_counter",
  {
    /** HMAC de la clave: no se guardan direcciones IP ni correos. */
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    resetAt: moment("reset_at").notNull(),
  },
  (t) => [index("rate_counter_reset_idx").on(t.resetAt)],
);
