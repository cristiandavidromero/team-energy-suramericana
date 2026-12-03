import "server-only";

import { createHash } from "node:crypto";

import { and, eq, isNotNull, isNull, max, sql } from "drizzle-orm";
import sharp from "sharp";

import { projectFile, projectFileAccess, projectRecord } from "@/db/schema";
import { detectBillFormat } from "@/lib/bill-files";
import { cleanFileName, MAX_PRIVATE_BYTES } from "@/lib/portal/file-limits";
import type { FileStatus } from "@/lib/portal/kinds";
import { checkPdf } from "@/lib/portal/pdf";
import { getRecordType, type AcceptedFiles } from "@/lib/portal/record-types";

import type { Actor } from "./access";
import { recordAudit } from "./audit";
import { detectOffice, officeTypes } from "./office-files";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { findRecord } from "./managed-projects";
import { authorizeClient, authorizeManager, notFound, requireId } from "./private-projects";
import {
  openPrivateStream,
  privateStorageMode,
  quarantinePrefix,
  removePrivateFile,
  requirePrivateStorage,
  storePrivateFile,
  takeQuarantined,
} from "./private-storage";

// Archivos privados de los proyectos. Nadie puede abrir un archivo en
// cuarentena. La revisión no reemplaza un antivirus: por eso solo el equipo
// puede subir archivos.

const MAX_PIXELS = 50_000_000;
const MAX_SIDE = 2400;

const invalid = (message: string) => new ServiceError("datos_invalidos", message);

/* ---------- Subir ---------- */

/** Se llama antes de leer el archivo. `uploadProjectFile` lo comprueba otra vez. */
export async function authorizeProjectUpload(actor: Actor, projectId: string, recordId: string) {
  await getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    await findRecord(tx, project.id, recordId);
  });
  requirePrivateStorage();
}

/** Tipos que acepta cada registro, para la subida directa al almacén. */
const contentTypes = (allowed: AcceptedFiles) => [
  ...(allowed.pdf ? ["application/pdf"] : []),
  ...(allowed.image ? ["image/jpeg", "image/png", "image/webp"] : []),
  ...(allowed.office ? Object.values(officeTypes).map(({ contentType }) => contentType) : []),
];

/** Una ruta de la cuarentena de este registro, sin trucos para salir de ella. */
function checkQuarantinePath(projectId: string, recordId: string, pathname: string) {
  const prefix = quarantinePrefix(requireId(projectId), requireId(recordId));
  const rest = pathname.slice(prefix.length);
  if (!pathname.startsWith(prefix) || !/^[A-Za-z0-9._-]{1,200}$/.test(rest) || rest.includes("..")) {
    throw invalid("La ruta del archivo no es válida.");
  }
}

/**
 * Antes de que el navegador suba un archivo directo al almacén: el mismo
 * permiso que una subida normal. Devuelve los tipos aceptados.
 */
export async function authorizeDirectUpload(actor: Actor, projectId: string, recordId: string, pathname: string) {
  if (privateStorageMode() !== "blob") throw new ServiceError("no_disponible", "La subida directa no está activa.");
  checkQuarantinePath(projectId, recordId, pathname);
  const kind = await getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    return (await findRecord(tx, project.id, recordId)).kind;
  });
  return contentTypes(getRecordType(kind).files);
}

/**
 * Termina una subida directa: saca el archivo de la cuarentena (siempre se
 * borra de allí) y lo revisa y guarda como cualquier otro.
 */
export async function uploadProjectFileFromQuarantine(
  actor: Actor,
  projectId: string,
  recordId: string,
  input: { pathname: string; name: string },
) {
  checkQuarantinePath(projectId, recordId, input.pathname);
  await authorizeProjectUpload(actor, projectId, recordId);
  const bytes = await takeQuarantined(input.pathname, MAX_PRIVATE_BYTES);
  return uploadProjectFile(actor, projectId, recordId, { name: input.name, bytes });
}

type Prepared = { bytes: Uint8Array; contentType: string; extension: string };

/** Crea la foto de nuevo: solo queda la imagen, sin ubicación ni otros datos ocultos. */
async function prepareImage(input: Uint8Array): Promise<Prepared> {
  try {
    const bytes = await sharp(input, { limitInputPixels: MAX_PIXELS, failOn: "error" })
      .rotate()
      .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
    return { bytes, contentType: "image/jpeg", extension: "jpg" };
  } catch {
    throw invalid("No pudimos abrir la foto. Use otra en JPG, PNG o WebP.");
  }
}

/** Decide por el contenido real, no por el nombre ni por lo que diga el navegador. */
async function prepare(input: Uint8Array, allowed: AcceptedFiles): Promise<Prepared> {
  if (input.length === 0 || input.length > MAX_PRIVATE_BYTES) throw invalid("El archivo debe pesar máximo 20 MB.");
  const format = detectBillFormat(input.subarray(0, 16));
  if (format === "pdf" && allowed.pdf) return { bytes: input, contentType: "application/pdf", extension: "pdf" };
  if (format && format !== "pdf" && allowed.image) return prepareImage(input);
  if (allowed.office) {
    const office = detectOffice(input);
    if (office === "macros") throw invalid("Ese archivo tiene macros y no se acepta. Guárdelo sin macros (.docx, .xlsx o .pptx).");
    if (office) return { bytes: input, ...officeTypes[office] };
    throw invalid("Use un PDF, un Word, un Excel, un PowerPoint (sin macros) o una foto JPG, PNG o WebP.");
  }
  throw invalid(
    allowed.pdf && allowed.image
      ? "Use un PDF o una foto JPG, PNG o WebP."
      : allowed.pdf
        ? "Use un PDF."
        : "Use una foto JPG, PNG o WebP.",
  );
}

function auditFile(tx: Executor, actor: Actor, projectId: string, action: string, details: Record<string, unknown>) {
  return recordAudit(tx, {
    actorId: actor.userId,
    action: `archivo_privado.${action}`,
    entityType: "proyecto_privado",
    entityId: projectId,
    details,
  });
}

/**
 * Agrega una versión nueva, oculta. Primero queda registrada en cuarentena y
 * después se revisa: si el servidor se detiene en la mitad, sigue en cuarentena.
 */
export async function uploadProjectFile(
  actor: Actor,
  projectId: string,
  recordId: string,
  input: { name: string; bytes: Uint8Array },
) {
  requirePrivateStorage();
  const kind = await getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    return (await findRecord(tx, project.id, recordId)).kind;
  });
  const file = await prepare(input.bytes, getRecordType(kind).files);
  const stored = await storePrivateFile(file.bytes, file.contentType);

  let created: { id: string; projectId: string; number: number };
  try {
    created = await getDb().transaction(async (tx) => {
      const project = await authorizeManager(tx, actor, projectId, { lock: true });
      const record = await findRecord(tx, project.id, recordId);
      if (record.archivedAt) throw new ServiceError("conflicto", "Está archivado. Primero reactívelo.");
      const [last] = await tx
        .select({ number: max(projectFile.number) })
        .from(projectFile)
        .where(and(eq(projectFile.projectId, project.id), eq(projectFile.recordId, record.id)));
      const [row] = await tx
        .insert(projectFile)
        .values({
          projectId: project.id,
          recordId: record.id,
          number: (last.number ?? 0) + 1,
          name: cleanFileName(input.name, file.extension),
          contentType: file.contentType,
          bytes: file.bytes.length,
          sha256: createHash("sha256").update(file.bytes).digest("hex"),
          storage: stored.storage,
          storageKey: stored.key,
          uploadedBy: actor.userId,
        })
        .returning({ id: projectFile.id, projectId: projectFile.projectId, number: projectFile.number });
      await auditFile(tx, actor, project.id, "subido", { registro: record.id, archivo: row.id, version: row.number });
      return row;
    });
  } catch (error) {
    await removePrivateFile(stored.storage, stored.key);
    throw error;
  }

  // Las fotos ya se crearon de nuevo, así que solo falta revisar los PDF.
  const problem = file.contentType === "application/pdf" ? checkPdf(file.bytes) : undefined;
  const status: FileStatus = problem ? "rechazado" : "disponible";
  // Los documentos los ve el cliente siempre: el archivo se muestra en cuanto pasa la revisión.
  const show = !problem && getRecordType(kind).alwaysVisible === true;
  await getDb().transaction(async (tx) => {
    await tx
      .update(projectFile)
      .set({ status, ...(show ? { visibleAt: sql`now()` } : {}) })
      .where(
        and(
          eq(projectFile.id, created.id),
          eq(projectFile.projectId, created.projectId),
          eq(projectFile.status, "cuarentena"),
        ),
      );
    await auditFile(tx, actor, created.projectId, problem ? "rechazado" : "revisado", {
      archivo: created.id,
      ...(problem ? { motivo: problem } : {}),
    });
  });
  if (problem) {
    await removePrivateFile(stored.storage, stored.key);
    throw invalid(problem);
  }
  return { id: created.id, number: created.number };
}

/** Muestra u oculta una versión. Las anteriores no cambian. */
export async function setFileVisible(actor: Actor, projectId: string, fileId: string, visible: boolean) {
  await getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId, { lock: true });
    const [file] = await tx
      .select({ id: projectFile.id, status: projectFile.status, visibleAt: projectFile.visibleAt, kind: projectRecord.kind })
      .from(projectFile)
      .innerJoin(
        projectRecord,
        and(eq(projectRecord.projectId, projectFile.projectId), eq(projectRecord.id, projectFile.recordId)),
      )
      .where(and(eq(projectFile.id, requireId(fileId)), eq(projectFile.projectId, project.id)));
    if (!file) throw notFound();
    if (!visible && getRecordType(file.kind).alwaysVisible) {
      throw new ServiceError("conflicto", "Los archivos siempre se muestran al cliente. Si uno ya no sirve, suba otra versión o archive el registro.");
    }
    if (file.status !== "disponible") throw new ServiceError("conflicto", "Este archivo no pasó la revisión.");
    if ((file.visibleAt !== null) === visible) return;
    await tx
      .update(projectFile)
      .set({ visibleAt: visible ? sql`now()` : null })
      .where(and(eq(projectFile.id, file.id), eq(projectFile.projectId, project.id)));
    await auditFile(tx, actor, project.id, visible ? "mostrado" : "ocultado", { archivo: file.id });
  });
}

/* ---------- Entregar ---------- */

/** El gestor asignado puede abrir cualquier versión revisada. */
async function managerCanOpen(tx: Executor, actor: Actor, projectId: string) {
  return authorizeManager(tx, actor, projectId).then(
    () => true,
    (error: unknown) => {
      if (error instanceof ServiceError && error.code !== "sin_sesion") return false;
      throw error;
    },
  );
}

/** El cliente, solo si el proyecto, el registro y la versión son visibles. */
async function clientCanOpen(tx: Executor, actor: Actor, projectId: string, fileId: string) {
  try {
    await authorizeClient(tx, actor, projectId);
  } catch (error) {
    if (error instanceof ServiceError && error.code !== "sin_sesion") return false;
    throw error;
  }
  const [visible] = await tx
    .select({ id: projectFile.id })
    .from(projectFile)
    .innerJoin(
      projectRecord,
      and(eq(projectRecord.projectId, projectFile.projectId), eq(projectRecord.id, projectFile.recordId)),
    )
    .where(
      and(
        eq(projectFile.id, fileId),
        eq(projectFile.projectId, projectId),
        isNotNull(projectFile.visibleAt),
        isNotNull(projectRecord.visibleAt),
        isNull(projectRecord.archivedAt),
      ),
    );
  return visible !== undefined;
}

/**
 * Abre un archivo después de comprobar el acceso y registra la entrega. Sin
 * acceso, responde igual que si el archivo no existiera. Quien llama lo cierra.
 */
export async function openProjectFile(actor: Actor, fileId: string) {
  const id = requireId(fileId);
  let stream: ReadableStream<Uint8Array> | undefined;
  try {
    return await getDb().transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(projectFile)
        .where(and(eq(projectFile.id, id), eq(projectFile.status, "disponible")));
      // Sin el archivo, también se comprueba la sesión: la respuesta no debe dar pistas.
      const projectId = row?.projectId ?? id;
      const allowed =
        (await managerCanOpen(tx, actor, projectId)) || (await clientCanOpen(tx, actor, projectId, id));
      if (!row || !allowed) throw notFound();

      stream = await openPrivateStream(row.storage, row.storageKey);
      await tx.insert(projectFileAccess).values({ projectId: row.projectId, fileId: row.id, userId: actor.userId });
      return { stream, name: row.name, contentType: row.contentType, bytes: row.bytes };
    });
  } catch (error) {
    await stream?.cancel().catch(() => {});
    throw error;
  }
}
