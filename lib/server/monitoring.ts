import "server-only";

import { and, asc, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { z } from "zod";

import { authUser, clientProject, monitoringImport, monitoringReading, monitoringSource } from "@/db/schema";
import { parseGenerationCsv, MAX_CSV_BYTES, type RowProblem } from "@/lib/monitoring/csv";
import { generationSummary, type Reading } from "@/lib/monitoring/series";
import { todayInBogota } from "@/lib/portal/format-day";

import type { Actor } from "./access";
import { recordAudit } from "./audit";
import { getDb, type Executor } from "./db";
import { ServiceError } from "./errors";
import { authorizeClient, authorizeManager, notFound, readInfo, requireId } from "./private-projects";

// Monitoreo de la generación. Por ahora, el gestor asignado carga archivos CSV.
// El cliente ve una fuente solo si está visible. Un día sin lectura se muestra
// como "sin datos", nunca como 0.

type Project = typeof clientProject.$inferSelect;

function audit(tx: Executor, actor: Actor, projectId: string, action: string, details: Record<string, unknown> = {}) {
  return recordAudit(tx, { actorId: actor.userId, action: `monitoreo.${action}`, entityType: "proyecto_privado", entityId: projectId, details });
}

async function findSource(tx: Executor, project: Project, sourceId: string, lock = false) {
  const query = tx
    .select()
    .from(monitoringSource)
    .where(and(eq(monitoringSource.id, requireId(sourceId)), eq(monitoringSource.projectId, project.id)));
  const [source] = lock ? await query.for("update") : await query;
  if (!source) throw notFound();
  return source;
}

/** Máximo físico de un día: la potencia del proyecto durante 24 horas. Sin potencia, un tope amplio. */
function dailyLimitWh(project: Project) {
  const info = readInfo(project);
  return info.potencia ? Math.round(info.potencia * 24 * 1000) : 10_000_000_000;
}

/* ---------- Gestor ---------- */

export async function listSources(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    const sources = await tx
      .select()
      .from(monitoringSource)
      .where(eq(monitoringSource.projectId, project.id))
      .orderBy(asc(monitoringSource.createdAt));
    const stats = await tx
      .select({
        sourceId: monitoringReading.sourceId,
        count: sql<number>`count(*)::int`,
        first: sql<string>`min(${monitoringReading.day})::text`,
        last: sql<string>`max(${monitoringReading.day})::text`,
      })
      .from(monitoringReading)
      .where(eq(monitoringReading.projectId, project.id))
      .groupBy(monitoringReading.sourceId);
    const imports = await tx
      .select({
        id: monitoringImport.id,
        sourceId: monitoringImport.sourceId,
        fileName: monitoringImport.fileName,
        replace: monitoringImport.replace,
        total: monitoringImport.total,
        inserted: monitoringImport.inserted,
        unchanged: monitoringImport.unchanged,
        replaced: monitoringImport.replaced,
        conflicts: monitoringImport.conflicts,
        rejected: monitoringImport.rejected,
        problems: monitoringImport.problems,
        createdAt: monitoringImport.createdAt,
        author: authUser.name,
      })
      .from(monitoringImport)
      .innerJoin(authUser, eq(authUser.id, monitoringImport.createdBy))
      .where(eq(monitoringImport.projectId, project.id))
      .orderBy(desc(monitoringImport.createdAt))
      .limit(100);
    return {
      project: { id: project.id, name: project.name },
      sources: sources.map((source) => ({
        id: source.id,
        name: source.name,
        provider: source.provider,
        visible: source.visibleAt !== null,
        readings: stats.find((stat) => stat.sourceId === source.id) ?? { count: 0, first: undefined, last: undefined },
        imports: imports.filter((item) => item.sourceId === source.id).slice(0, 10),
      })),
    };
  });
}

const sourceSchema = z.strictObject({
  name: z.string().trim().min(2, "Escriba el nombre.").max(80, "Use máximo 80 caracteres."),
  provider: z.string().trim().max(120, "Use máximo 120 caracteres."),
});

export async function createSource(actor: Actor, projectId: string, input: z.input<typeof sourceSchema>) {
  const data = sourceSchema.parse(input);
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId, { lock: true });
    const [created] = await tx
      .insert(monitoringSource)
      .values({ projectId: project.id, name: data.name, provider: data.provider || null, createdBy: actor.userId })
      .returning({ id: monitoringSource.id });
    await audit(tx, actor, project.id, "fuente_creada", { fuente: created.id });
    return created;
  });
}

/** Solo se muestra si tiene lecturas. */
export async function setSourceVisible(actor: Actor, projectId: string, sourceId: string, visible: boolean) {
  await getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId, { lock: true });
    const source = await findSource(tx, project, sourceId);
    if ((source.visibleAt !== null) === visible) return;
    if (visible) {
      const [reading] = await tx.select({ day: monitoringReading.day }).from(monitoringReading).where(eq(monitoringReading.sourceId, source.id)).limit(1);
      if (!reading) throw new ServiceError("datos_invalidos", "Primero cargue lecturas.");
    }
    await tx
      .update(monitoringSource)
      .set({ visibleAt: visible ? sql`now()` : null })
      .where(and(eq(monitoringSource.id, source.id), eq(monitoringSource.projectId, project.id)));
    await audit(tx, actor, project.id, visible ? "fuente_mostrada" : "fuente_ocultada", { fuente: source.id });
  });
}

const importSchema = z.strictObject({
  fileName: z.string().trim().min(1).max(200),
  text: z.string().max(MAX_CSV_BYTES, "El archivo pesa más de 1 MB. Divídalo en varios."),
  replace: z.boolean(),
});

/**
 * Carga un archivo. Un día nuevo se agrega; uno igual no cambia; uno con otro
 * valor queda en conflicto, salvo que se pida reemplazarlo. Nada se duplica,
 * aunque se cargue el mismo archivo dos veces o al mismo tiempo.
 */
export async function importReadings(actor: Actor, projectId: string, sourceId: string, input: z.input<typeof importSchema>) {
  const data = importSchema.parse(input);
  const parsed = parseGenerationCsv(data.text);
  return getDb().transaction(async (tx) => {
    const project = await authorizeManager(tx, actor, projectId);
    // Las cargas de la misma fuente pasan de una en una.
    const source = await findSource(tx, project, sourceId, true);
    const today = todayInBogota();
    const limit = dailyLimitWh(project);

    const problems: RowProblem[] = [...parsed.problems];
    const valid = parsed.rows.filter((row) => {
      if (row.day > today) problems.push({ line: row.line, message: `El día ${row.day} todavía no ha pasado.` });
      else if (row.day < "2000-01-01") problems.push({ line: row.line, message: "La fecha es demasiado antigua." });
      else if (row.wh > limit) problems.push({ line: row.line, message: "El valor supera lo que el sistema puede producir en un día. Revise la unidad (kWh)." });
      else return true;
      return false;
    });
    if (valid.length === 0 && problems.length === 0) throw new ServiceError("datos_invalidos", "El archivo no tiene filas.");

    const existing = valid.length
      ? await tx
          .select({ day: monitoringReading.day, wh: monitoringReading.energyWh })
          .from(monitoringReading)
          .where(and(eq(monitoringReading.sourceId, source.id), inArray(monitoringReading.day, valid.map((row) => row.day))))
      : [];
    const known = new Map(existing.map((row) => [row.day, row.wh]));
    const fresh = valid.filter((row) => !known.has(row.day));
    const unchanged = valid.filter((row) => known.get(row.day) === row.wh);
    const different = valid.filter((row) => known.has(row.day) && known.get(row.day) !== row.wh);
    if (!data.replace) {
      for (const row of different) {
        problems.push({ line: row.line, message: `El día ${row.day} ya tiene otro valor. Para corregirlo, cargue el archivo con «Reemplazar».` });
      }
    }

    const [created] = await tx
      .insert(monitoringImport)
      .values({
        projectId: project.id,
        sourceId: source.id,
        fileName: data.fileName,
        replace: data.replace,
        total: parsed.rows.length + parsed.problems.length,
        inserted: fresh.length,
        unchanged: unchanged.length,
        replaced: data.replace ? different.length : 0,
        conflicts: data.replace ? 0 : different.length,
        rejected: problems.length - (data.replace ? 0 : different.length),
        problems: problems.sort((a, b) => a.line - b.line).slice(0, 50),
        createdBy: actor.userId,
      })
      .returning({ id: monitoringImport.id });

    if (fresh.length) {
      await tx.insert(monitoringReading).values(
        fresh.map((row) => ({ projectId: project.id, sourceId: source.id, day: row.day, energyWh: row.wh, importId: created.id })),
      );
    }
    if (data.replace) {
      for (const row of different) {
        await tx
          .update(monitoringReading)
          .set({ energyWh: row.wh, importId: created.id, updatedAt: sql`now()` })
          .where(and(eq(monitoringReading.sourceId, source.id), eq(monitoringReading.day, row.day)));
      }
    }
    await audit(tx, actor, project.id, "lecturas_cargadas", {
      fuente: source.id,
      carga: created.id,
      nuevas: fresh.length,
      reemplazadas: data.replace ? different.length : 0,
    });
    return {
      inserted: fresh.length,
      unchanged: unchanged.length,
      replaced: data.replace ? different.length : 0,
      conflicts: data.replace ? 0 : different.length,
      problems: problems.slice(0, 50),
    };
  });
}

/* ---------- Lo que ve el cliente ---------- */

/** Fuentes visibles con su resumen. La usan el portal y la vista previa del gestor. */
async function buildGeneration(tx: Executor, project: Project) {
  const sources = await tx
    .select()
    .from(monitoringSource)
    .where(and(eq(monitoringSource.projectId, project.id), isNotNull(monitoringSource.visibleAt)))
    .orderBy(asc(monitoringSource.createdAt));
  const today = todayInBogota();
  // Basta con los últimos dos años para los totales por mes; el total histórico se suma aparte.
  const start = new Date(`${today}T00:00:00Z`);
  start.setUTCDate(start.getUTCDate() - 730);
  const since = start.toISOString().slice(0, 10);
  return Promise.all(
    sources.map(async (source) => {
      const rows = await tx
        .select({ day: monitoringReading.day, wh: monitoringReading.energyWh })
        .from(monitoringReading)
        .where(and(eq(monitoringReading.sourceId, source.id), gte(monitoringReading.day, since)))
        .orderBy(asc(monitoringReading.day));
      const [all] = await tx
        .select({ total: sql<number>`coalesce(sum(${monitoringReading.energyWh}), 0)::bigint`, first: sql<string | null>`min(${monitoringReading.day})::text` })
        .from(monitoringReading)
        .where(eq(monitoringReading.sourceId, source.id));
      const [lastImport] = await tx
        .select({ at: monitoringImport.createdAt })
        .from(monitoringImport)
        .where(eq(monitoringImport.sourceId, source.id))
        .orderBy(desc(monitoringImport.createdAt))
        .limit(1);
      const summary = generationSummary(rows as Reading[], today);
      return {
        id: source.id,
        name: source.name,
        provider: source.provider,
        today,
        ...summary,
        total: Number(all.total),
        firstDay: all.first ?? undefined,
        /** Cuándo se cargó el último archivo. */
        updatedAt: lastImport?.at,
      };
    }),
  );
}

export type Generation = Awaited<ReturnType<typeof buildGeneration>>;

export async function getClientGeneration(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => buildGeneration(tx, await authorizeClient(tx, actor, projectId)));
}

export async function getManagerGeneration(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => buildGeneration(tx, await authorizeManager(tx, actor, projectId)));
}

/** Para mostrar el módulo: hay al menos una fuente visible. */
export async function hasClientGeneration(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => {
    const project = await authorizeClient(tx, actor, projectId);
    const [source] = await tx
      .select({ id: monitoringSource.id })
      .from(monitoringSource)
      .where(and(eq(monitoringSource.projectId, project.id), isNotNull(monitoringSource.visibleAt)))
      .limit(1);
    return source !== undefined;
  });
}
