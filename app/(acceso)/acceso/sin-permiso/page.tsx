import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SignOutButton } from "@/components/access/sign-out-button";
import { getCurrentAccess } from "@/lib/server/session";

export const metadata: Metadata = { title: "Sin permiso" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function Page() {
  if (!(await getCurrentAccess())) redirect("/acceso");

  return (
    <>
      <h1 className="font-heading text-3xl font-bold tracking-tight">Su cuenta no tiene acceso al panel</h1>
      <p className="mt-4 mb-6 leading-relaxed text-muted-foreground">
        Si lo necesita, pídale a un administrador que le asigne un rol.
      </p>
      <SignOutButton />
    </>
  );
}
