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
