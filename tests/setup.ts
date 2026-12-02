import { vi } from "vitest";

import { emailFailure, outbox, type SentEmail } from "./outbox";

// Va en setupFiles para activarse antes de cargar los servicios: ningún correo sale del computador.
vi.mock("@/lib/server/account-email", async (original) => ({
  ...(await original<typeof import("@/lib/server/account-email")>()),
  sendAccountEmail: async (email: SentEmail) => {
    if (emailFailure.enabled) throw new Error("correo simulado con falla");
    outbox.push(email);
  },
}));
