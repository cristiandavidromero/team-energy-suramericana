import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { buttonVariants } from "@/components/ui/button";
import { formatMoment } from "@/lib/format-moment";
import { listAudit } from "@/lib/server/audit";
import { requirePage } from "@/lib/server/session";

export const metadata: Metadata = { title: "Auditoría" };

const actionLabels: Partial<Record<string, string>> = {
  "acceso.contrasena_correcta": "Escribió su contraseña correctamente",
  "acceso.completo": "Ingresó con la verificación en dos pasos",
  "segundo_factor.activado": "Activó la verificación en dos pasos",
  "codigos_recuperacion.generados": "Generó códigos de recuperación",
  "contrasena.cambiada": "Cambió su contraseña",
  "contrasena.restablecida": "Restableció su contraseña con un enlace",
  "identidad.confirmada": "Confirmó su identidad",
  "sesiones.cerradas": "Cerró sus otras sesiones",
  "invitacion.creada": "Creó una invitación",
  "invitacion.aceptada": "Aceptó una invitación",
  "invitacion.anulada": "Anuló una invitación",
  "usuario.roles_cambiados": "Cambió los roles de una persona",
  "usuario.bloqueado": "Bloqueó una cuenta",
  "usuario.reactivado": "Reactivó una cuenta",
  "usuario.segundo_factor_restablecido": "Restableció la verificación de una persona",
  "contenido.importado": "Importó un contenido desde los archivos del sitio",
  "contenido.creado": "Creó un contenido",
  "contenido.guardado": "Guardó una versión de un contenido",
  "contenido.enviado_a_revision": "Envió un contenido a revisión",
  "contenido.devuelto": "Devolvió un contenido a borrador",
  "contenido.publicado": "Publicó un contenido",
  "contenido.ocultado": "Ocultó un contenido del sitio",
  "contenido.mostrado": "Volvió a mostrar un contenido en el sitio",
  "contenido.restaurado": "Restauró una versión anterior de un contenido",
  "contenido.reordenado": "Cambió el orden de un contenido",
  "archivo.subido": "Subió una foto o un video",
  "archivo.editado": "Cambió el nombre o la descripción de un archivo",
  "archivo.archivado": "Archivó una foto o un video",
  "archivo.reactivado": "Reactivó una foto o un video",
};

const cursor = z.coerce.number().int().positive().optional().catch(undefined);

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function AuditPage({ searchParams }: PageProps<"/admin/auditoria">) {
  const access = await requirePage("auditoria.ver");
  const { antes } = await searchParams;
  const { events, next } = await listAudit(access, cursor.parse(antes));

  return (
    <>
      <h1 className="text-headline">Auditoría</h1>
      <p className="mt-5 max-w-2xl text-lead text-muted-foreground">
        Registro de accesos y cambios. No se puede modificar ni borrar desde el panel.
      </p>

      {events.length > 0 ? (
        <ol className="mt-12 divide-y divide-border border-y border-border">
          {events.map((event) => (
            <li key={event.id} className="grid gap-2 py-5 md:grid-cols-[13rem_1fr] md:gap-6">
              <time dateTime={event.occurredAt.toISOString()} className="text-sm text-muted-foreground">
                {formatMoment(event.occurredAt)}
              </time>
              <div className="min-w-0">
                <p>
                  <span className="font-medium">{event.actorName ?? "Sistema"}</span>:{" "}
                  {actionLabels[event.action] ?? event.action}
                </p>
                <p className="mt-1 font-mono text-xs break-all text-muted-foreground">
                  {event.entityType} {event.entityId}
                </p>
                {Object.keys(event.details).length > 0 && (
                  <pre className="mt-2 font-mono text-xs break-all whitespace-pre-wrap text-muted-foreground">
                    {JSON.stringify(event.details)}
                  </pre>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-12">No hay más eventos.</p>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        {antes !== undefined && (
          <Link href="/admin/auditoria" className={buttonVariants({ variant: "outline" })}>
            Ver los más recientes
          </Link>
        )}
        {next !== undefined && (
          <Link href={`/admin/auditoria?antes=${next}`} className={buttonVariants({ variant: "outline" })}>
            Ver eventos anteriores
          </Link>
        )}
      </div>
    </>
  );
}
