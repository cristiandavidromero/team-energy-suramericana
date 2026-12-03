import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";

import { EmptyState, PageHeader } from "@/components/admin/page-parts";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
  "usuario.eliminado": "Eliminó una cuenta",
  "usuario.reactivado": "Reactivó una cuenta",
  "usuario.segundo_factor_restablecido": "Restableció la verificación de una persona",
  "contenido.importado": "Importó un contenido desde los archivos del sitio",
  "contenido.creado": "Creó un contenido",
  "contenido.guardado": "Guardó una versión de un contenido",
  "contenido.enviado_a_revision": "Envió un contenido a revisión",
  "contenido.devuelto": "Devolvió un contenido a borrador",
  "contenido.publicado": "Publicó un contenido",
  "contenido.ocultado": "Ocultó un contenido del sitio",
  "contenido.eliminado": "Eliminó un contenido",
  "contenido.mostrado": "Volvió a mostrar un contenido en el sitio",
  "contenido.restaurado": "Restauró una versión anterior de un contenido",
  "contenido.reordenado": "Cambió el orden de un contenido",
  "archivo.subido": "Subió una foto o un video",
  "archivo.editado": "Cambió el nombre o la descripción de un archivo",
  "archivo.archivado": "Archivó una foto o un video",
  "archivo.reactivado": "Reactivó una foto o un video",
  "empresa.creada": "Creó una empresa",
  "empresa.suspendida": "Suspendió el acceso de una empresa",
  "empresa.reactivada": "Reactivó el acceso de una empresa",
  "empresa.usuario_agregado": "Agregó a una persona a una empresa",
  "empresa.usuario_quitado": "Quitó a una persona de una empresa",
  "proyecto_privado.creado": "Creó un proyecto de cliente",
  "proyecto_privado.gestor_asignado": "Asignó un gestor a un proyecto de cliente",
  "proyecto_privado.gestor_quitado": "Quitó un gestor de un proyecto de cliente",
  "proyecto_privado.datos_guardados": "Guardó los datos de un proyecto de cliente",
  "proyecto_privado.mostrado": "Mostró un proyecto al cliente",
  "proyecto_privado.ocultado": "Ocultó un proyecto al cliente",
  "proyecto_privado.etapas_guardadas": "Guardó el cronograma de un proyecto",
  "proyecto_privado.cronograma_mostrado": "Mostró el cronograma al cliente",
  "proyecto_privado.cronograma_ocultado": "Ocultó el cronograma al cliente",
  "proyecto_privado.registro_creado": "Creó un registro en un proyecto de cliente",
  "proyecto_privado.registro_guardado": "Guardó un registro de un proyecto de cliente",
  "proyecto_privado.registro_mostrado": "Mostró un registro al cliente",
  "proyecto_privado.registro_ocultado": "Ocultó un registro al cliente",
  "proyecto_privado.registro_archivado": "Archivó un registro de un proyecto de cliente",
  "proyecto_privado.registro_reactivado": "Reactivó un registro de un proyecto de cliente",
  "empresa.pagos_permitidos": "Permitió que una persona vea los pagos de su empresa",
  "empresa.pagos_retirados": "Quitó a una persona el acceso a los pagos",
  "pago.registrado": "Registró un movimiento de pagos",
  "pago.anulado": "Anuló un movimiento de pagos",
  "pago.mostrados": "Mostró los pagos de un proyecto al cliente",
  "pago.ocultados": "Ocultó los pagos de un proyecto al cliente",
  "referidos.solicitud_recibida": "Llegó una solicitud para el programa de referidos",
  "referidos.solicitud_aprobada": "Aprobó una solicitud de referidor",
  "referidos.solicitud_rechazada": "Rechazó una solicitud de referidor",
  "referidos.condiciones_aceptadas": "Aceptó las condiciones de referidos",
  "referidos.prospecto_registrado": "Registró una recomendación",
  "referidos.prospecto_retirado": "Retiró una recomendación",
  "referidos.prospecto_actualizado": "Cambió el estado de una recomendación",
  "referidos.condiciones_creadas": "Creó una versión de las condiciones de referidos",
  "referidos.condiciones_publicadas": "Publicó una versión de las condiciones de referidos",
  "referidos.condiciones_retiradas": "Retiró las condiciones de referidos",
  "comision.abierta": "Abrió una comisión",
  "comision.causar": "Marcó una comisión como causada",
  "comision.solicitar": "Solicitó la aprobación de una comisión",
  "comision.aprobar": "Aprobó una comisión",
  "comision.programar": "Programó el pago de una comisión",
  "comision.pagar": "Registró el pago de una comisión",
  "comision.descartar": "Anuló o descartó una comisión",
  "comision.ajuste": "Registró un ajuste de una comisión",
  "monitoreo.fuente_creada": "Agregó una fuente de generación",
  "monitoreo.fuente_mostrada": "Mostró la generación al cliente",
  "monitoreo.fuente_ocultada": "Ocultó la generación al cliente",
  "monitoreo.lecturas_cargadas": "Cargó lecturas de generación",
  "sistema.limpieza": "Limpieza diaria de datos vencidos",
  "empresa.renombrada": "Cambió el nombre de una empresa",
  "empresa.eliminada": "Eliminó una empresa",
  "proyecto_privado.bitacora_agregada": "Agregó un día a la bitácora de obra",
  "proyecto_privado.bitacora_eliminada": "Quitó un día de la bitácora de obra",
  "proyecto_privado.eliminado": "Eliminó un proyecto de cliente",
  "proyecto_privado.renombrado": "Cambió el nombre de un proyecto de cliente",
  "archivo.eliminado": "Eliminó un archivo de la biblioteca",
  "alerta.error_inesperado": "Alerta: error inesperado en el sitio",
  "alerta.ingresos_fallidos": "Alerta: muchos ingresos fallidos en pocos minutos",
  "alerta.accesos_denegados": "Alerta: una cuenta intentó muchas veces abrir datos sin acceso",
  "alerta.limpieza_fallida": "Alerta: la limpieza diaria falló",
  "soporte.creado": "Creó un caso de soporte",
  "soporte.respuesta_cliente": "Respondió en un caso de soporte (cliente)",
  "soporte.respuesta_equipo": "Respondió en un caso de soporte (equipo)",
  "soporte.nota_interna": "Agregó una nota interna a un caso",
  "soporte.actualizado": "Cambió el estado, la prioridad o la asignación de un caso",
  "archivo_privado.subido": "Subió un archivo privado",
  "archivo_privado.revisado": "Un archivo privado pasó la revisión automática",
  "archivo_privado.rechazado": "La revisión automática rechazó un archivo privado",
  "archivo_privado.mostrado": "Mostró un archivo privado al cliente",
  "archivo_privado.ocultado": "Ocultó un archivo privado al cliente",
};

/** Detalles legibles: «clave: valor», uno por línea. */
function detailLines(details: Record<string, unknown>) {
  return Object.entries(details).map(([key, value]) => {
    const text = Array.isArray(value) ? value.join(", ") : typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
    return `${key.replace(/_/g, " ")}: ${text}`;
  });
}

const cursor = z.coerce.number().int().positive().optional().catch(undefined);

// Espera a comprobar la sesión (ver el layout).
export const instant = false;

export default async function AuditPage({ searchParams }: PageProps<"/admin/auditoria">) {
  const access = await requirePage("auditoria.ver");
  const { antes } = await searchParams;
  const { events, next } = await listAudit(access, cursor.parse(antes));

  return (
    <>
      <PageHeader
        title="Auditoría"
        description="Registro de accesos y cambios. No se puede modificar ni borrar desde el panel."
      />

      {events.length > 0 ? (
        <Table caption="Eventos de la auditoría">
          <TableHeader>
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Persona</TableHead>
              <TableHead>Qué pasó</TableHead>
              <TableHead>Detalles</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => (
              <TableRow key={event.id} className="align-top">
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  <time dateTime={event.occurredAt.toISOString()}>{formatMoment(event.occurredAt)}</time>
                </TableCell>
                <TableCell className="min-w-36 font-medium">{event.actorName ?? "Sistema"}</TableCell>
                <TableCell className="min-w-44">{actionLabels[event.action] ?? event.action}</TableCell>
                <TableCell className="min-w-52 text-xs text-muted-foreground">
                  <p className="font-mono break-all">
                    {event.entityType} {event.entityId}
                  </p>
                  {detailLines(event.details).map((line) => (
                    <p key={line} className="mt-1 break-all">
                      {line}
                    </p>
                  ))}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <EmptyState>No hay más eventos.</EmptyState>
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
