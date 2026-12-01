import { randomBytes } from "node:crypto";

import { base32 } from "@better-auth/utils/base32";
import { createOTP } from "@better-auth/utils/otp";
import { eq } from "drizzle-orm";
import { inject } from "vitest";

import { authAccount, authSession, authUser, rateCounter, authRateLimit, userRole } from "@/db/schema";
import type { Role } from "@/lib/roles";
import type { Actor } from "@/lib/server/access";
import { getAuth } from "@/lib/server/auth";
import { handleAuthRequest } from "@/lib/server/auth-handler";
import { getDb } from "@/lib/server/db";

import { outbox } from "./outbox";

export const ORIGIN = "http://localhost:3000";

process.env.DATABASE_URL = inject("appUrl");
process.env.BETTER_AUTH_URL = ORIGIN;
process.env.BETTER_AUTH_SECRET = randomBytes(32).toString("hex");

export function lastToken() {
  const email = outbox.at(-1);
  if (!email) throw new Error("No hay correos");
  return tokenFrom(email.action.url);
}

export function tokenFrom(url: string) {
  const token = new URLSearchParams(new URL(url).hash.slice(1)).get("token");
  if (!token) throw new Error("El enlace no tiene código");
  return token;
}

export const randomEmail = () => `persona-${randomBytes(6).toString("hex")}@example.com`;
export const randomPassword = () => randomBytes(12).toString("base64url");

/** Borra los contadores para que una prueba no afecte a otra. */
export async function clearLimits() {
  await getDb().delete(rateCounter);
  await getDb().delete(authRateLimit);
}

export async function createUser(roles: Role[]) {
  const id = crypto.randomUUID();
  const email = randomEmail();
  const password = randomPassword();
  const hash = await (await getAuth().$context).password.hash(password);
  const db = getDb();
  await db.insert(authUser).values({ id, name: "Persona de prueba", email, emailVerified: true });
  await db
    .insert(authAccount)
    .values({ id: crypto.randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash });
  if (roles.length > 0) await db.insert(userRole).values(roles.map((role) => ({ userId: id, role })));
  return { id, email, password };
}

/** Navegador mínimo: guarda las cookies entre solicitudes. */
export class Browser {
  private readonly cookies = new Map<string, string>();
  constructor(private readonly ip = `10.0.${randomBytes(1)[0]}.${randomBytes(1)[0]}`) {}

  headers() {
    return new Headers({
      "content-type": "application/json",
      origin: ORIGIN,
      "x-forwarded-for": this.ip,
      cookie: [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; "),
    });
  }

  async send(route: string, body: unknown = {}, method = "POST") {
    const response = await handleAuthRequest(
      new Request(`${ORIGIN}/api/auth${route}`, {
        method,
        headers: this.headers(),
        body: method === "GET" ? undefined : JSON.stringify(body),
      }),
    );
    for (const cookie of response.headers.getSetCookie()) {
      const [pair, ...attributes] = cookie.split(";");
      const [name, ...value] = pair.split("=");
      if (attributes.some((a) => /max-age=0$/i.test(a.trim()))) this.cookies.delete(name);
      else this.cookies.set(name, value.join("="));
    }
    const text = await response.text();
    return { status: response.status, body: (text ? JSON.parse(text) : {}) as Record<string, unknown> };
  }

  async actor(): Promise<Actor | undefined> {
    const session = await getAuth().api.getSession({ headers: this.headers() });
    return session ? { userId: session.user.id, sessionId: session.session.id } : undefined;
  }

  async requireActor(): Promise<Actor> {
    const actor = await this.actor();
    if (!actor) throw new Error("No hay sesión");
    return actor;
  }
}

export function totpCode(totpURI: unknown) {
  const secret = new URL(String(totpURI)).searchParams.get("secret");
  if (!secret) throw new Error("Falta el secreto");
  return createOTP(new TextDecoder().decode(base32.decode(secret))).totp();
}

/** Ingresa y activa el segundo factor, como en el primer acceso de una persona. */
export async function enroll(user: { email: string; password: string }, browser = new Browser()) {
  const signIn = await browser.send("/sign-in/email", { email: user.email, password: user.password });
  if (signIn.status !== 200) throw new Error(`Ingreso falló: ${signIn.status}`);
  const enabled = await browser.send("/two-factor/enable", { password: user.password });
  if (enabled.status !== 200) throw new Error(`Activación falló: ${JSON.stringify(enabled)}`);
  const verified = await browser.send("/two-factor/verify-totp", { code: await totpCode(enabled.body.totpURI) });
  if (verified.status !== 200) throw new Error(`Código falló: ${JSON.stringify(verified)}`);
  return {
    browser,
    totpURI: enabled.body.totpURI as string,
    backupCodes: enabled.body.backupCodes as string[],
  };
}

/** Persona con sesión completa e identidad confirmada. */
export async function signedIn(roles: Role[], { confirmed = true } = {}) {
  const user = await createUser(roles);
  const enrolled = await enroll(user);
  const actor = await enrolled.browser.requireActor();
  if (confirmed) {
    await getDb().update(authSession).set({ confirmedAt: new Date() }).where(eq(authSession.id, actor.sessionId));
  }
  return { ...user, ...enrolled, actor };
}
