import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { formatMoment } from "@/lib/format-moment";
import type { listOwnSessions } from "@/lib/server/own-account";

import { ChangePasswordForm, CloseOtherSessions, NewBackupCodesForm } from "./account-forms";

type AccountSectionsProps = {
  sessions: Awaited<ReturnType<typeof listOwnSessions>>;
  /** Para los clientes es opcional. */
  twoFactorEnabled: boolean;
};

/** Sesiones, contraseña y verificación de la propia cuenta. */
export function AccountSections({ sessions, twoFactorEnabled }: AccountSectionsProps) {
  return (
    <>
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

      {twoFactorEnabled ? (
        <section aria-labelledby="codigos" className="mt-16">
          <h2 id="codigos" className="text-title">
            Códigos de recuperación
          </h2>
          <NewBackupCodesForm />
        </section>
      ) : (
        <section aria-labelledby="verificacion" className="mt-16">
          <h2 id="verificacion" className="text-title">
            Verificación en dos pasos
          </h2>
          <p className="mt-3 mb-6 max-w-2xl text-muted-foreground">
            Es opcional y la recomendamos: además de su contraseña, se pide un código de su celular. Así, nadie entra
            solo con su contraseña.
          </p>
          <Link href="/acceso/activar" className={buttonVariants({ variant: "outline" })}>
            Activar la verificación
          </Link>
        </section>
      )}
    </>
  );
}
