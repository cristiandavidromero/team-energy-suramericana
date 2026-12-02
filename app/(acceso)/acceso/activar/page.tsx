import type { Metadata } from "next";
import Link from "next/link";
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
  if (access.strong) redirect("/acceso/entrar");

  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Verificación en dos pasos</h1>
      <TwoFactorSetup />
      {/* Para los clientes y los referidores es opcional: pueden volver sin activarla. */}
      {(access.portal || access.referrals) && (
        <p className="mt-6 text-center">
          <Link href={access.portal ? "/mi-team-energy/cuenta" : "/referidos/cuenta"} className="underline underline-offset-4 hover:text-sun-300">
            Volver sin activarla
          </Link>
        </p>
      )}
      <SignOutButton className="mt-6 text-center" />
    </>
  );
}
