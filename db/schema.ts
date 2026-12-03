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
  numeric,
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
  applicationStatuses,
  caseCategories,
  caseEventKinds,
  casePriorities,
  caseStatuses,
  commissionStatuses,
  fileStatuses,
  leadModalities,
  leadStatuses,
  paymentKinds,
  recordKinds,
  termsStatuses,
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
    /** Si tiene fecha, la persona no puede entrar. */
    blockedAt: moment("blocked_at"),
    /**
     * Cuenta eliminada: sin acceso, roles, empresas ni correo. La fila queda para
     * que la auditoría y el historial sigan diciendo quién hizo cada cosa.
     */
    deletedAt: moment("deleted_at"),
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
    /** Fase del cronograma a la que pertenece la actividad, por ejemplo «Comienzo de obra». */
    phase: text("phase").notNull().default(""),
    /** Quién hace la actividad: team_energy, team_energy_cliente o cliente. Vacío si no se indicó. */
    responsible: text("responsible").notNull().default(""),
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

/**
 * Bitácora de obra de un proyecto (hoja «Bitácora» de la plantilla de la
 * empresa): personas, horas y lo instalado cada día. Solo la ve el equipo.
 */
export const workLog = pgTable(
  "work_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    day: date("day", { mode: "string" }).notNull(),
    activity: text("activity").notNull(),
    people: integer("people").notNull(),
    /** Horas trabajadas por cada persona ese día. */
    hoursPerPerson: numeric("hours_per_person", { precision: 4, scale: 1, mode: "number" }).notNull(),
    modules: integer("modules"),
    /** Potencia instalada ese día, en kWp. */
    kwp: numeric("kwp", { precision: 10, scale: 3, mode: "number" }),
    note: text("note").notNull().default(""),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("work_log_project_idx").on(t.projectId, t.day),
    check("work_log_people", sql`${t.people} between 1 and 500`),
    check("work_log_hours", sql`${t.hoursPerPerson} > 0 and ${t.hoursPerPerson} <= 24`),
    check("work_log_modules", sql`${t.modules} is null or ${t.modules} >= 0`),
    check("work_log_kwp", sql`${t.kwp} is null or ${t.kwp} >= 0`),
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

/* ---------- Referidos ---------- */

export const termsStatusEnum = pgEnum("referral_terms_status", termsStatuses);
export const applicationStatusEnum = pgEnum("referral_application_status", applicationStatuses);
export const leadStatusEnum = pgEnum("referral_lead_status", leadStatuses);
export const leadModalityEnum = pgEnum("referral_modality", leadModalities);
export const commissionStatusEnum = pgEnum("referral_commission_status", commissionStatuses);

/**
 * Versión de las condiciones del programa. Su contenido no cambia: para
 * corregirlo se crea otra versión. Solo una puede estar vigente.
 */
export const referralTerms = pgTable(
  "referral_terms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    number: integer("number").notNull().unique().generatedAlwaysAsIdentity(),
    /** Ficticia: solo funciona en desarrollo. */
    example: boolean("example").notNull(),
    title: text("title").notNull(),
    /** Porcentajes en puntos básicos: 2 % = 200. */
    commercialRate: integer("commercial_rate").notNull(),
    managedRate: integer("managed_rate").notNull(),
    base: text("base").notNull(),
    causation: text("causation").notNull(),
    payment: text("payment").notNull(),
    participation: text("participation").notNull(),
    protectionDays: integer("protection_days").notNull(),
    body: text("body").notNull(),
    status: termsStatusEnum("status").notNull().default("borrador"),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
    publishedAt: moment("published_at"),
    retiredAt: moment("retired_at"),
  },
  (t) => [
    uniqueIndex("referral_terms_current_idx").on(t.status).where(sql`${t.status} = 'vigente'`),
    check("referral_terms_rates", sql`${t.commercialRate} between 1 and 5000 and ${t.managedRate} between 1 and 5000`),
    check("referral_terms_protection", sql`${t.protectionDays} between 1 and 3650`),
  ],
);

/** Solicitud pública para participar. El equipo la revisa antes de invitar. */
export const referralApplication = pgTable(
  "referral_application",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    city: text("city").notNull(),
    message: text("message"),
    status: applicationStatusEnum("status").notNull().default("pendiente"),
    reviewedBy: text("reviewed_by").references(() => authUser.id, { onDelete: "restrict" }),
    reviewedAt: moment("reviewed_at"),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("referral_application_pending_idx").on(t.email).where(sql`${t.status} = 'pendiente'`),
    check("referral_application_email_lower", sql`${t.email} = lower(${t.email})`),
  ],
);

/** Código del referidor. Solo identifica a quién recomienda: nunca sirve para entrar. */
export const referrer = pgTable("referrer", {
  userId: text("user_id")
    .primaryKey()
    .references(() => authUser.id, { onDelete: "restrict" }),
  code: text("code").notNull().unique(),
  createdAt: moment("created_at").notNull().defaultNow(),
});

/** Qué versión de las condiciones aceptó cada referidor y cuándo. Solo se puede agregar. */
export const referralAcceptance = pgTable(
  "referral_acceptance",
  {
    userId: text("user_id")
      .notNull()
      .references(() => referrer.userId, { onDelete: "restrict" }),
    termsId: uuid("terms_id")
      .notNull()
      .references(() => referralTerms.id, { onDelete: "restrict" }),
    acceptedAt: moment("accepted_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.termsId] })],
);

/** Prospecto recomendado. La identificación principal es el NIT o el documento, sin puntos ni guiones. */
export const referralLead = pgTable(
  "referral_lead",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    referrerId: text("referrer_id")
      .notNull()
      .references(() => referrer.userId, { onDelete: "restrict" }),
    /** Versión que el referidor había aceptado al registrarlo. */
    registeredTermsId: uuid("registered_terms_id")
      .notNull()
      .references(() => referralTerms.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    document: text("document").notNull(),
    contactName: text("contact_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    city: text("city").notNull(),
    notes: text("notes"),
    status: leadStatusEnum("status").notNull().default("recibido"),
    /** Otro prospecto activo con la misma identificación. Queda en revisión. */
    duplicateOf: uuid("duplicate_of").references((): AnyPgColumn => referralLead.id, { onDelete: "restrict" }),
    modality: leadModalityEnum("modality"),
    /** Por qué se eligió la modalidad. */
    modalityReason: text("modality_reason"),
    /** Versión vigente cuando el equipo lo aceptó. No cambia después. */
    appliedTermsId: uuid("applied_terms_id").references(() => referralTerms.id, { onDelete: "restrict" }),
    version: integer("version").notNull().default(1),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    // Dos prospectos activos con la misma identificación son imposibles, aunque lleguen al mismo tiempo.
    uniqueIndex("referral_lead_document_idx")
      .on(t.document)
      .where(sql`${t.duplicateOf} is null and ${t.status} not in ('perdido', 'no_aceptado', 'vencido', 'retirado')`),
    index("referral_lead_referrer_idx").on(t.referrerId),
    index("referral_lead_status_idx").on(t.status, t.updatedAt),
    check("referral_lead_document", sql`${t.document} ~ '^[0-9]{5,15}$'`),
    check("referral_lead_duplicate_review", sql`${t.duplicateOf} is null or ${t.status} in ('en_revision', 'no_aceptado', 'retirado')`),
    check(
      "referral_lead_accepted_terms",
      sql`(${t.status} in ('recibido', 'en_revision', 'no_aceptado', 'retirado')) or (${t.appliedTermsId} is not null and ${t.modality} is not null)`,
    ),
  ],
);

/** Historial de cada prospecto. Las notas son internas. Solo se puede agregar. */
export const referralLeadEvent = pgTable(
  "referral_lead_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => referralLead.id, { onDelete: "restrict" }),
    authorId: text("author_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    status: leadStatusEnum("status").notNull(),
    note: text("note"),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [index("referral_lead_event_lead_idx").on(t.leadId, t.id)],
);

/**
 * Comisión de un prospecto ganado. La solicitan, la aprueban y registran su
 * pago tres personas distintas, y ninguna puede ser el referidor. La base lo exige.
 */
export const referralCommission = pgTable(
  "referral_commission",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    leadId: uuid("lead_id")
      .notNull()
      .unique()
      .references(() => referralLead.id, { onDelete: "restrict" }),
    /** Copia del referidor del prospecto, para comprobar quién participa. */
    referrerId: text("referrer_id")
      .notNull()
      .references(() => referrer.userId, { onDelete: "restrict" }),
    termsId: uuid("terms_id")
      .notNull()
      .references(() => referralTerms.id, { onDelete: "restrict" }),
    modality: leadModalityEnum("modality").notNull(),
    /** Puntos básicos de la versión aplicada. */
    rate: integer("rate").notNull(),
    status: commissionStatusEnum("status").notNull().default("pendiente"),
    /** Base aprobada, en pesos enteros. */
    baseAmount: bigint("base_amount", { mode: "number" }),
    amount: bigint("amount", { mode: "number" }),
    requestedBy: text("requested_by").references(() => authUser.id, { onDelete: "restrict" }),
    requestedAt: moment("requested_at"),
    approvedBy: text("approved_by").references(() => authUser.id, { onDelete: "restrict" }),
    approvedAt: moment("approved_at"),
    scheduledOn: date("scheduled_on", { mode: "string" }),
    paidBy: text("paid_by").references(() => authUser.id, { onDelete: "restrict" }),
    paidOn: date("paid_on", { mode: "string" }),
    paymentReference: text("payment_reference"),
    version: integer("version").notNull().default(1),
    createdAt: moment("created_at").notNull().defaultNow(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("referral_commission_status_idx").on(t.status),
    check(
      "referral_commission_people",
      sql`(${t.requestedBy} is null or ${t.requestedBy} <> ${t.referrerId})
        and (${t.approvedBy} is null or (${t.approvedBy} <> ${t.referrerId} and ${t.approvedBy} <> ${t.requestedBy}))
        and (${t.paidBy} is null or (${t.paidBy} <> ${t.referrerId} and ${t.paidBy} <> ${t.requestedBy} and ${t.paidBy} <> ${t.approvedBy}))`,
    ),
    check(
      "referral_commission_steps",
      sql`(${t.status} not in ('en_aprobacion', 'aprobada', 'programada', 'pagada') or (${t.requestedBy} is not null and ${t.baseAmount} > 0 and ${t.amount} >= 0))
        and (${t.status} not in ('aprobada', 'programada', 'pagada') or ${t.approvedBy} is not null)
        and (${t.status} <> 'pagada' or (${t.paidBy} is not null and ${t.paidOn} is not null))`,
    ),
  ],
);

/** Cambios de cada comisión. Solo se puede agregar. */
export const referralCommissionEvent = pgTable(
  "referral_commission_event",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    commissionId: uuid("commission_id")
      .notNull()
      .references(() => referralCommission.id, { onDelete: "restrict" }),
    authorId: text("author_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    status: commissionStatusEnum("status").notNull(),
    note: text("note"),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [index("referral_commission_event_idx").on(t.commissionId, t.id)],
);

/** Devoluciones y correcciones de una comisión pagada. Solo se puede agregar. */
export const referralCommissionAdjustment = pgTable(
  "referral_commission_adjustment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    commissionId: uuid("commission_id")
      .notNull()
      .references(() => referralCommission.id, { onDelete: "restrict" }),
    amount: bigint("amount", { mode: "number" }).notNull(),
    reason: text("reason").notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [check("referral_commission_adjustment_amount", sql`${t.amount} <> 0`)],
);

/* ---------- Monitoreo ---------- */

/**
 * Fuente de lecturas de un proyecto: por ahora, archivos CSV que carga el
 * gestor. La conexión con la API de cada fabricante llegará con el piloto (D15).
 */
export const monitoringSource = pgTable(
  "monitoring_source",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => clientProject.id, { onDelete: "restrict" }),
    name: text("name").notNull(),
    /** Marca y modelo del equipo, si se conocen. */
    provider: text("provider"),
    /** Lo nuevo empieza oculto. */
    visibleAt: moment("visible_at"),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [unique("monitoring_source_project_key").on(t.projectId, t.id)],
);

/** Cada carga de un archivo, con su resultado. Solo se puede agregar. */
export const monitoringImport = pgTable(
  "monitoring_import",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id").notNull(),
    sourceId: uuid("source_id").notNull(),
    fileName: text("file_name").notNull(),
    /** Se pidió reemplazar los días que ya tenían otro valor. */
    replace: boolean("replace").notNull(),
    total: integer("total").notNull(),
    inserted: integer("inserted").notNull(),
    unchanged: integer("unchanged").notNull(),
    replaced: integer("replaced").notNull(),
    conflicts: integer("conflicts").notNull(),
    rejected: integer("rejected").notNull(),
    /** Primeras líneas con problemas: [{ line, message }]. */
    problems: jsonb("problems").$type<{ line: number; message: string }[]>().notNull(),
    createdBy: text("created_by")
      .notNull()
      .references(() => authUser.id, { onDelete: "restrict" }),
    createdAt: moment("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("monitoring_import_project_key").on(t.projectId, t.id),
    index("monitoring_import_source_idx").on(t.sourceId, t.createdAt),
    foreignKey({
      name: "monitoring_import_source_fk",
      columns: [t.projectId, t.sourceId],
      foreignColumns: [monitoringSource.projectId, monitoringSource.id],
    }),
  ],
);

/** Energía de un día, en Wh. Un solo valor por fuente y día: las lecturas no se duplican. */
export const monitoringReading = pgTable(
  "monitoring_reading",
  {
    projectId: uuid("project_id").notNull(),
    sourceId: uuid("source_id").notNull(),
    day: date("day", { mode: "string" }).notNull(),
    energyWh: bigint("energy_wh", { mode: "number" }).notNull(),
    /** Carga que dejó este valor. */
    importId: uuid("import_id").notNull(),
    updatedAt: moment("updated_at").notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceId, t.day] }),
    foreignKey({
      name: "monitoring_reading_source_fk",
      columns: [t.projectId, t.sourceId],
      foreignColumns: [monitoringSource.projectId, monitoringSource.id],
    }),
    foreignKey({
      name: "monitoring_reading_import_fk",
      columns: [t.projectId, t.importId],
      foreignColumns: [monitoringImport.projectId, monitoringImport.id],
    }),
    check("monitoring_reading_energy", sql`${t.energyWh} >= 0`),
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
