import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/access/sign-out-button";
import { TwoFactorSetup } from "@/components/access/two-factor-setup";
import { getCurrentAccess } from "@/lib/server/session";

export const metadata: Metadata = { title: "Activar la verificación en dos pasos" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function Page() {
  const access = await getCurrentAccess();
  if (!access) redirect("/acceso");
  if (access.strong) redirect("/admin");

  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Verificación en dos pasos</h1>
      <TwoFactorSetup />
      <SignOutButton className="mt-6 text-center" />
    </>
  );
}
