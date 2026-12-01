import type { Metadata } from "next";

import { ChangePasswordForm, CloseOtherSessions, NewBackupCodesForm } from "@/components/admin/account-forms";
import { formatMoment } from "@/lib/format-moment";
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

      <section aria-labelledby="sesiones" className="mt-14">
        <h2 id="sesiones" className="text-title">
          Sesiones abiertas
        </h2>
        <p className="mt-3 text-muted-foreground">
          Cada sesión dura máximo 12 horas. Si no reconoce alguna, cierre las otras y cambie su contraseña.
        </p>
        <ul className="mt-5 max-w-3xl divide-y divide-border border-y border-border">
          {sessions.map((session) => (
            <li key={session.id} className="py-4">
              <p className="font-medium">
                {session.current ? "Esta sesión" : "Otra sesión"}, desde {formatMoment(session.createdAt)}
              </p>
              <p className="mt-1 text-sm break-words text-muted-foreground">
                {session.userAgent || "Dispositivo desconocido"}
              </p>
            </li>
          ))}
        </ul>
        {sessions.length > 1 && (
          <div className="mt-6 max-w-3xl">
            <CloseOtherSessions />
          </div>
        )}
      </section>

      <section aria-labelledby="contrasena" className="mt-16">
        <h2 id="contrasena" className="text-title">
          Cambiar la contraseña
        </h2>
        <ChangePasswordForm />
      </section>

      <section aria-labelledby="codigos" className="mt-16">
        <h2 id="codigos" className="text-title">
          Códigos de recuperación
        </h2>
        <NewBackupCodesForm />
      </section>
    </>
  );
}
