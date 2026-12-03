import type { Metadata } from "next";

import { PageHeader } from "@/components/admin/page-parts";
import { AccountSections } from "@/components/admin/account-sections";
import { listOwnSessions } from "@/lib/server/own-account";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Mi cuenta" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function AccountPage() {
  const access = await requirePage();
  const sessions = await listOwnSessions(access);

  return (
    <>
      <PageHeader title="Mi cuenta" description="Su contraseña, sus sesiones abiertas y la verificación en dos pasos." />
      <AccountSections sessions={sessions} twoFactorEnabled />
    </>
  );
}
