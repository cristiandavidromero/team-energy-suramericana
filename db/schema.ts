import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { contentTypes } from "../lib/cms/type-names";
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
