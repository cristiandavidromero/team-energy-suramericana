import type { Route } from "next";
import { redirect } from "next/navigation";

import { getCurrentAccess, homeFor } from "@/lib/server/session";

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

/** Después de ingresar, lleva a cada persona al panel o al portal. */
export default async function Page() {
  const access = await getCurrentAccess();
  redirect((access ? homeFor(access) : "/acceso") as Route);
}
