import { roleInfo } from "@/lib/roles";
import { requirePage } from "@/lib/server/session";

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function AdminPage() {
  const access = await requirePage();

  return (
    <>
      <h1 className="text-headline">Hola, {access.name}</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Este es el panel privado de Team Energy. Los contenidos y los proyectos se agregarán en las próximas
        fases.
      </p>

      <h2 className="mt-14 text-title">Sus roles</h2>
      <dl className="mt-5 max-w-2xl divide-y divide-border border-y border-border">
        {access.roles.map((role) => (
          <div key={role} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:gap-4">
            <dt className="font-medium">{roleInfo[role].label}</dt>
            <dd className="text-muted-foreground">{roleInfo[role].description}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
