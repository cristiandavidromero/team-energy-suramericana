import "server-only";

import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { and, eq, isNull, ne } from "drizzle-orm";

import {
  authAccount,
  authRateLimit,
  authSession,
  authTwoFactor,
  authUser,
  authVerification,
} from "@/db/schema";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/lib/password-policy";

import { accountUrl, sendAccountEmail } from "./account-email";
import { noteLoginFailure } from "./alerts";
import { recordAudit } from "./audit";
import { getDb } from "./db";
import { consumeLimit, resetLimit } from "./limits";

/**
 * Únicas rutas abiertas de /api/auth. Las demás responden 404, también las que
 * agregue una actualización. No hay registro público y nadie puede quitar su
 * propio segundo factor: lo restablece un administrador.
 */
export const allowedAuthRoutes: ReadonlySet<string> = new Set([
  "POST /sign-in/email",
  "POST /sign-out",
  "POST /two-factor/enable",
  "POST /two-factor/verify-totp",
  "POST /two-factor/verify-backup-code",
  "POST /two-factor/generate-backup-codes",
  "POST /request-password-reset",
  "POST /reset-password",
  "POST /change-password",
]);

const SECOND_FACTOR_PATHS = new Set(["/two-factor/verify-totp", "/two-factor/verify-backup-code"]);

/** Rutas que, con el segundo factor activo, dependen de cómo se creó la sesión. */
const SESSION_GUARDED_PATHS = new Set([
  ...SECOND_FACTOR_PATHS,
  "/two-factor/generate-backup-codes",
  "/change-password",
]);

const HOUR = 60 * 60;
/** Cambios de la propia cuenta que quedan en la auditoría cuando terminan bien. */
const AUDITED_PATHS: Partial<Record<string, string>> = {
  "/change-password": "contrasena.cambiada",
  "/two-factor/generate-backup-codes": "codigos_recuperacion.generados",
};

const LOGIN_LIMIT = 10;
const LOGIN_WINDOW = 15 * 60 * 1000;

const loginKey = (email: string) => `ingreso:${email.trim().toLowerCase()}`;

function createAuth() {
  const baseURL = process.env.BETTER_AUTH_URL;
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!baseURL || !secret) throw new Error("Faltan BETTER_AUTH_URL o BETTER_AUTH_SECRET");
  if (secret.length < 32) throw new Error("BETTER_AUTH_SECRET debe tener al menos 32 caracteres");

  return betterAuth({
    appName: "Team Energy",
    baseURL,
    secret,
    trustedOrigins: [baseURL],
    telemetry: { enabled: false },
    database: drizzleAdapter(getDb(), {
      provider: "pg",
      schema: {
        user: authUser,
        session: authSession,
        account: authAccount,
        verification: authVerification,
        twoFactor: authTwoFactor,
        rateLimit: authRateLimit,
      },
    }),

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: MIN_PASSWORD,
      maxPasswordLength: MAX_PASSWORD,
      resetPasswordTokenExpiresIn: HOUR,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, token }) => {
        const [current] = await getDb()
          .select({ blockedAt: authUser.blockedAt })
          .from(authUser)
          .where(eq(authUser.id, user.id));
        if (!current || current.blockedAt) return;

        await sendAccountEmail({
          to: user.email,
          subject: "Cambie su contraseña de Team Energy",
          title: "Cambiar la contraseña",
          lines: ["Recibimos una solicitud para cambiar la contraseña de su usuario en Team Energy."],
          note: "El enlace vence en 1 hora y solo se puede usar una vez. Si no lo pidió, ignore este mensaje: su contraseña no cambia.",
          action: { label: "Cambiar la contraseña", url: accountUrl("/acceso/restablecer", token) },
        });
      },
      onPasswordReset: async ({ user }) => {
        await recordAudit(getDb(), {
          actorId: user.id,
          action: "contrasena.restablecida",
          entityType: "usuario",
          entityId: user.id,
        });
      },
    },

    user: {
      additionalFields: {
        blockedAt: { type: "date", required: false, input: false, returned: false },
      },
    },

    session: {
      // Sin caché en la cookie: al cerrar una sesión o bloquear una cuenta, el efecto es inmediato.
      cookieCache: { enabled: false },
      // Duración fija: no se alarga con el uso.
      expiresIn: 12 * HOUR,
      disableSessionRefresh: true,
      additionalFields: {
        twoFactorAt: { type: "date", required: false, input: false, returned: false },
        confirmedAt: { type: "date", required: false, input: false, returned: false },
      },
    },

    rateLimit: {
      // También en desarrollo, para probar lo mismo que en producción.
      enabled: true,
      storage: "database",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/two-factor/*": { window: 60, max: 5 },
        "/request-password-reset": { window: 15 * 60, max: 3 },
        "/reset-password": { window: 15 * 60, max: 5 },
        "/change-password": { window: 15 * 60, max: 5 },
      },
    },

    advanced: {
      // Better Auth lo desactiva en las pruebas si no se indica.
      disableOriginCheck: false,
      useSecureCookies: baseURL.startsWith("https://"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      ipAddress: {
        ipAddressHeaders: [process.env.VERCEL ? "x-vercel-forwarded-for" : "x-forwarded-for"],
      },
    },

    databaseHooks: {
      session: {
        create: {
          before: async (session, context) => {
            const [user] = await getDb()
              .select({ blockedAt: authUser.blockedAt })
              .from(authUser)
              .where(eq(authUser.id, session.userId));
            if (!user || user.blockedAt) return false;

            // Better Auth copia los datos de la sesión anterior al reemplazarla.
            // Las marcas de seguridad siempre se deciden aquí.
            const twoFactorAt = SECOND_FACTOR_PATHS.has(context?.path ?? "") ? new Date() : null;
            return { data: { ...session, twoFactorAt, confirmedAt: null } };
          },
          after: async (session, context) => {
            const strong = SECOND_FACTOR_PATHS.has(context?.path ?? "");
            await recordAudit(getDb(), {
              actorId: session.userId,
              action: strong ? "acceso.completo" : "acceso.contrasena_correcta",
              entityType: "usuario",
              entityId: session.userId,
            });
          },
        },
      },
      user: {
        update: {
          after: async (user, context) => {
            if (context?.path !== "/two-factor/verify-totp" || !user.twoFactorEnabled) return;
            // Se acaba de activar: se cierran las sesiones que solo usaron la contraseña.
            await getDb().transaction(async (tx) => {
              await tx
                .delete(authSession)
                .where(and(eq(authSession.userId, user.id), isNull(authSession.twoFactorAt)));
              await recordAudit(tx, {
                actorId: user.id,
                action: "segundo_factor.activado",
                entityType: "usuario",
                entityId: user.id,
              });
            });
          },
        },
      },
    },

    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path === "/sign-in/email") {
          // Límite por cuenta, aunque los intentos lleguen desde muchas direcciones.
          const email = typeof ctx.body?.email === "string" ? ctx.body.email : "";
          if (!(await consumeLimit(loginKey(email), LOGIN_LIMIT, LOGIN_WINDOW))) {
            await noteLoginFailure();
            throw new APIError("TOO_MANY_REQUESTS", { code: "ACCOUNT_LIMITED" });
          }
        }
        // Solo en solicitudes del navegador: la confirmación de identidad llama a
        // Better Auth desde el servidor y tiene su propio límite por usuario.
        if (ctx.request && SESSION_GUARDED_PATHS.has(ctx.path)) {
          const current = await getSessionFromCtx(ctx);
          if (current) {
            const [row] = await getDb()
              .select({ enabled: authUser.twoFactorEnabled, twoFactorAt: authSession.twoFactorAt })
              .from(authSession)
              .innerJoin(authUser, eq(authUser.id, authSession.userId))
              .where(eq(authSession.id, current.session.id));
            // Con la sesión abierta y el segundo factor activo, estas rutas
            // solo servirían para probar códigos.
            const probing = SECOND_FACTOR_PATHS.has(ctx.path);
            if (!row || (row.enabled && (probing || !row.twoFactorAt))) {
              throw new APIError("FORBIDDEN", { code: "SECOND_FACTOR_REQUIRED" });
            }
          }
        }
        if (ctx.path === "/change-password") {
          // Better Auth reemplazaría la sesión y perdería la marca del segundo
          // factor. La sesión actual se conserva y las demás se cierran en `after`.
          return { context: { ...ctx, body: { ...ctx.body, revokeOtherSessions: false } } };
        }
        if (SECOND_FACTOR_PATHS.has(ctx.path) && ctx.body?.trustDevice) {
          // No se recuerdan dispositivos: el segundo factor se pide en cada ingreso.
          return { context: { ...ctx, body: { ...ctx.body, trustDevice: false } } };
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        // Contraseña o código equivocados: cuentan para la alerta de ingresos fallidos.
        if ((ctx.path === "/sign-in/email" || SECOND_FACTOR_PATHS.has(ctx.path)) && ctx.context.returned instanceof APIError) {
          await noteLoginFailure();
        }
        const newSession = ctx.context.newSession;
        if (SECOND_FACTOR_PATHS.has(ctx.path) && newSession) {
          await resetLimit(loginKey(newSession.user.email));
        }
        const current = ctx.context.session;
        const action = AUDITED_PATHS[ctx.path];
        if (current && action && !(ctx.context.returned instanceof APIError)) {
          const { id: sessionId, userId } = current.session;
          await getDb().transaction(async (tx) => {
            if (ctx.path === "/change-password") {
              await tx
                .delete(authSession)
                .where(and(eq(authSession.userId, userId), ne(authSession.id, sessionId)));
              await tx.update(authSession).set({ confirmedAt: null }).where(eq(authSession.id, sessionId));
            }
            await recordAudit(tx, { actorId: userId, action, entityType: "usuario", entityId: userId });
          });
        }
      }),
    },

    plugins: [
      twoFactor({ issuer: "Team Energy" }),
      // Siempre al final: pasa las cookies a las Server Actions.
      nextCookies(),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

/** Se crea la primera vez que se usa, para que el sitio público compile sin base de datos. */
export function getAuth(): Auth {
  return (instance ??= createAuth());
}
