import { afterAll, expect, it } from "vitest";

import { handleAuthRequest } from "@/lib/server/auth-handler";
import { closeDb } from "@/lib/server/db";

import { createUser } from "./helpers";

const SECURE_ORIGIN = "https://plataforma.example.com";
// Antes de crear la primera sesión: Better Auth lee esta dirección al iniciar.
process.env.BETTER_AUTH_URL = SECURE_ORIGIN;

afterAll(closeDb);

it("con HTTPS, la cookie de sesión no se puede leer con JavaScript ni enviar sin cifrar", async () => {
  const { email, password } = await createUser(["editor"]);
  const response = await handleAuthRequest(
    new Request(`${SECURE_ORIGIN}/api/auth/sign-in/email`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: SECURE_ORIGIN, "x-forwarded-for": "10.7.0.1" },
      body: JSON.stringify({ email, password }),
    }),
  );

  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const cookies = response.headers.getSetCookie().filter((cookie) => cookie.includes("session"));
  expect(cookies.length).toBeGreaterThan(0);
  for (const cookie of cookies) {
    expect(cookie).toMatch(/^__Secure-/);
    expect(cookie).toMatch(/; HttpOnly/i);
    expect(cookie).toMatch(/; Secure/i);
    expect(cookie).toMatch(/; SameSite=Lax/i);
    expect(cookie).not.toMatch(/; Domain=/i);
  }
  // Las sesiones duran 12 horas.
  expect(cookies[0]).toMatch(/Max-Age=43200/i);
});
