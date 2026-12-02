import { z } from "zod";

import { handleApi } from "@/lib/server/api";
import { listAudit } from "@/lib/server/audit";
import { ServiceError } from "@/lib/server/errors";

const cursorSchema = z.coerce.number().int().positive().optional();

/** Auditoría, del evento más reciente al más antiguo. `?before=` trae la página siguiente. */
export function GET(request: Request) {
  return handleApi(request, async (actor) => {
    const before = cursorSchema.safeParse(new URL(request.url).searchParams.get("before") ?? undefined);
    if (!before.success) throw new ServiceError("datos_invalidos", "El valor de before no es válido.");
    return listAudit(actor, before.data);
  });
}
