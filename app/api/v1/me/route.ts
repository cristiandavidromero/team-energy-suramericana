import { authorize } from "@/lib/server/access";
import { handleApi } from "@/lib/server/api";
import { getDb } from "@/lib/server/db";

/** Datos y permisos de la persona que tiene la sesión. */
export function GET(request: Request) {
  return handleApi(request, async (actor) => {
    const access = await authorize(getDb(), actor, "panel.entrar");
    return {
      id: access.userId,
      name: access.name,
      email: access.email,
      roles: access.roles,
      permissions: [...access.permissions].sort(),
    };
  });
}
