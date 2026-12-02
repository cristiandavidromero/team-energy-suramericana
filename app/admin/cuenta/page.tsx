import type { Metadata } from "next";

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
      <h1 className="text-headline">Mi cuenta</h1>
      <AccountSections sessions={sessions} twoFactorEnabled />
    </>
  );
}
