import type { Metadata } from "next";

import { AccountSections } from "@/components/admin/account-sections";
import { listOwnSessions } from "@/lib/server/own-account";
import { requirePortalPage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Mi cuenta" };

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function PortalAccountPage() {
  const access = await requirePortalPage();
  const sessions = await listOwnSessions(access);

  return (
    <>
      <h1 className="text-headline">Mi cuenta</h1>
      <p className="mt-3 break-all text-muted-foreground">{access.email}</p>
      <AccountSections sessions={sessions} twoFactorEnabled={access.twoFactorEnabled} />
    </>
  );
}
