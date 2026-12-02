import "server-only";

import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { and, eq, inArray, max, or, sql } from "drizzle-orm";

import { contentEntry, contentRedirect, mediaAsset } from "@/db/schema";
import { logos } from "@/content/logos";
import { mediaImages, mediaVideos } from "@/content/media.generated";
import { fileProjects, toProject, type FileProject } from "@/content/projects";
import { fileSingles } from "@/content/site-data";
import { getFileChapters } from "@/lib/academia";
import { getFileProducts } from "@/lib/catalog";
import {
  contentDefinitions,
  fieldTypes,
  type ContentData,
  type ContentType,
  type FieldTypeName,
} from "@/lib/cms/definitions";
import { mapValues, type AnyValues, type ClipRef, type Fields, type PhotoRef } from "@/lib/cms/fields";
import { PHOTO_PREFIX } from "@/lib/cms/markdown";
import type { ProjectData } from "@/lib/cms/project-data";
import { singleTypes, type SingleType } from "@/lib/cms/type-names";
import { getFileCourses } from "@/lib/courses";
import { getFileResults } from "@/lib/results";
import { getFileVideos } from "@/lib/videos";

import { recordAudit } from "./audit";
import { CONTENT_LOCK, insertRevision } from "./content";
import { getDb, type Executor } from "./db";
import { readPublishedProjects } from "./public-projects";
import { toChapter, toCourse, toProduct, toVideo } from "./site-collections";
import { fileSource, readPublishedEntries, toPublicData } from "./site-content";

/* ---------- Biblioteca ---------- */

type MediaFile = Omit<typeof mediaAsset.$inferInsert, "id">;

const readableName = (id: string) => id.replaceAll("-", " ").replace(/^./, (letter) => letter.toUpperCase());

/** Datos de una foto o un video de public, con la huella de su contenido. */
async function describe(url: string, rest: Omit<MediaFile, "url" | "sha256" | "bytes" | "storage">) {
  const bytes = await readFile(path.join(process.cwd(), "public", url));
  return {
    ...rest,
    url,
    storage: "repositorio" as const,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    bytes: bytes.length,
  };
}

/** Agrega a la biblioteca las fotos, los videos y los logos del sitio que falten. */
async function importMedia(tx: Executor) {
  const files = await Promise.all([
    ...Object.entries(mediaImages).map(([id, image]) =>
      describe(image.src, {
        kind: "imagen",
        name: readableName(id),
        width: image.width,
        height: image.height,
        blurDataUrl: image.blurDataURL,
        defaultAlt: image.alt,
      }),
    ),
    ...Object.entries(mediaVideos).map(([id, video]) =>
      describe(video.src1080, {
        kind: "video",
        name: readableName(id),
        smallUrl: video.src720,
        posterUrl: video.poster,
        width: video.width,
        height: video.height,
        blurDataUrl: video.blurDataURL,
      }),
    ),
    ...fileSingles.entidades.lista.map(({ nombre, logo }) => {
      const file = Object.values(logos).find(({ src }) => src === logo?.assetId);
      if (!file) throw new Error(`Falta el logo de ${nombre}`);
      return describe(file.src, {
        kind: "imagen",
        name: `Logo: ${nombre}`.slice(0, 120),
        width: file.width,
        height: file.height,
        blurDataUrl: "",
        defaultAlt: nombre,
      });
    }),
  ]);

  const created = await tx.insert(mediaAsset).values(files).onConflictDoNothing().returning({ id: mediaAsset.id });
  const rows = await tx
    .select({ id: mediaAsset.id, url: mediaAsset.url })
    .from(mediaAsset)
    .where(inArray(mediaAsset.url, files.map((file) => file.url)));
  const byUrl = new Map(rows.map((row) => [row.url, row.id]));
  const assetId = (url: string) => {
    const id = byUrl.get(url);
    if (!id) throw new Error(`No está en la biblioteca: ${url}`);
    return id;
  };
  return { created: created.length, assetId };
}

type AssetId = (url: string) => string;

/** En los archivos, el identificador de una foto o un video es su dirección. */
function withLibraryIds<K extends FieldTypeName>(type: K, data: ContentData[K], assetId: AssetId): ContentData[K] {
  return mapValues(fieldTypes[type].fields as Fields, data as AnyValues, (field, value) =>
    value && (field.kind === "photo" || field.kind === "clip")
      ? { ...(value as PhotoRef | ClipRef), assetId: assetId((value as PhotoRef | ClipRef).assetId) }
      : value,
  ) as ContentData[K];
}

/** Las fotos del texto pasan a ser referencias a la biblioteca. */
const withPhotoRefs = (body: string, assetId: AssetId) =>
  body.replace(/\]\((\/media\/[^)\s]+)\)/g, (_, url: string) => `](${PHOTO_PREFIX}${assetId(url)})`);

/* ---------- Contenido de los archivos ---------- */

function projectData(project: FileProject, assetId: AssetId): ProjectData {
  const { gallery, video, ...data } = toProject(project);
  return {
    ...data,
    gallery: gallery.map(({ src, alt }) => ({ assetId: assetId(src), alt })),
    video:
      video?.source === "archivo"
        ? { source: "archivo", assetId: assetId(video.src1080), title: video.title, caption: video.caption }
        : null,
  };
}

function productData(assetId: AssetId): ContentData["producto"][] {
  return getFileProducts().map((product) => {
    if (product.pdf) throw new Error(`${product.nombre}: el CMS todavía no admite fichas en PDF.`);
    return {
      nombre: product.nombre,
      slug: product.slug,
      tipo: product.tipo,
      resumen: product.resumen,
      destacado: product.destacado ?? { valor: "", unidad: "", dato: "" },
      precio: product.precio ?? null,
      caracteristicas: product.caracteristicas,
      usos: product.usos,
      entradas: product.entradas,
      salidas: product.salidas,
      ficha: product.ficha,
      fotos: product.fotos.map(({ archivo, descripcion }) => ({ foto: { assetId: assetId(archivo), alt: descripcion } })),
      nota_fotos: product.nota_fotos ?? "",
      texto: withPhotoRefs(product.body, assetId),
      revisado: product.revisado,
    };
  });
}

function articleData(assetId: AssetId): ContentData["articulo"][] {
  return getFileChapters().map((chapter) => ({
    titulo: chapter.title,
    slug: chapter.slug,
    resumen: chapter.summary,
    diagrama: chapter.diagram ?? "",
    texto: withPhotoRefs(chapter.body, assetId),
    fuentes: chapter.sources,
    revisado: chapter.reviewed,
  }));
}

function videoData(): ContentData["video"][] {
  return getFileVideos().map(({ titulo, resumen, youtube, revisado }) => ({ titulo, resumen, youtube, revisado }));
}

function courseData(assetId: AssetId): ContentData["curso"][] {
  return getFileCourses()
    .filter((course) => !course.example)
    .map((course) => ({
      nombre: course.nombre,
      slug: course.slug,
      resumen: course.resumen,
      modalidad: course.modalidad,
      lugar: course.lugar,
      inicio: course.inicio,
      fin: course.fin ?? "",
      horario: course.horario,
      duracion: course.duracion,
      inscripciones: course.inscripciones,
      cierre: course.cierre,
      cupos: course.cupos ?? null,
      precio: course.precio ?? null,
      dirigido_a: course.dirigido_a,
      temario: course.temario,
      requisitos: course.requisitos,
      incluye: course.incluye,
      texto: withPhotoRefs(course.body, assetId),
      revisado: course.revisado,
    }));
}

/* ---------- Importación ---------- */

/** Crea un contenido ya publicado. Debe cumplir las mismas reglas que en el panel. */
async function insertPublished<K extends ContentType>(tx: Executor, type: K, input: ContentData[K]) {
  const definition = contentDefinitions[type];
  const data = definition.publish.parse(input);
  const [last] = await tx
    .select({ position: max(contentEntry.position) })
    .from(contentEntry)
    .where(eq(contentEntry.type, type));
  const [entry] = await tx
    .insert(contentEntry)
    .values({ type, position: (last.position ?? 0) + 1 })
    .returning({ id: contentEntry.id });
  const { imagen, video } = definition.assets(data);
  const revision = await insertRevision(tx, {
    type,
    entryId: entry.id,
    data,
    authorId: null,
    assetIds: [...imagen, ...video],
  });
  const slug = definition.slug(data, entry.id);
  await tx
    .update(contentEntry)
    .set({
      slug,
      draftRevisionId: revision.id,
      publishedRevisionId: revision.id,
      publishedAt: sql`now()`,
    })
    .where(eq(contentEntry.id, entry.id));
  await recordAudit(tx, {
    actorId: null,
    action: "contenido.importado",
    entityType: type,
    entityId: entry.id,
    details: { titulo: definition.title(data) },
  });
  return slug;
}

/** También cuenta si el contenido cambió de dirección en el CMS. */
async function exists(tx: Executor, type: ContentType, slug: string) {
  const [row] = await tx
    .select({ id: contentEntry.id })
    .from(contentEntry)
    .leftJoin(contentRedirect, and(eq(contentRedirect.entryId, contentEntry.id), eq(contentRedirect.type, type)))
    .where(and(eq(contentEntry.type, type), or(eq(contentEntry.slug, slug), eq(contentRedirect.slug, slug))));
  return row !== undefined;
}

async function hasEntries(tx: Executor, type: ContentType) {
  const [row] = await tx.select({ id: contentEntry.id }).from(contentEntry).where(eq(contentEntry.type, type)).limit(1);
  return row !== undefined;
}

/**
 * Para comparar: los campos opcionales que faltan y los que están en
 * `undefined` son lo mismo, y las fotos del texto se comparan sin su marca.
 */
const plain = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value ?? null).replaceAll(`](${PHOTO_PREFIX}/`, "](/"));

function assertSame(label: string, actual: unknown, expected: unknown) {
  if (!isDeepStrictEqual(plain(actual), plain(expected))) {
    throw new Error(`"${label}" no quedó igual al del sitio. No se guardó ningún cambio.`);
  }
}

export type ImportResult = { media: number; imported: string[]; skipped: string[] };

/**
 * Pasa el contenido de los archivos al CMS, ya publicado. Se hace todo o nada:
 * si algo importado no queda igual al sitio, no se guarda ningún cambio. Lo que
 * ya existe no se toca, aunque se haya editado u ocultado.
 */
export async function importContent(): Promise<ImportResult> {
  // El archivo solo dice que hay autorización; el CMS también pide la fecha y el lugar donde está guardada.
  if (getFileResults().some((result) => !result.example)) {
    throw new Error(
      "Hay comparaciones de facturas en content/resultados/. Créelas en el panel, donde se registra la autorización del cliente, y quítelas de esa carpeta.",
    );
  }

  return getDb().transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${CONTENT_LOCK})`);
    const { created, assetId } = await importMedia(tx);
    const imported = new Set<string>();
    const skipped: string[] = [];
    const key = (type: ContentType, slug: string) => `${type}/${slug}`;

    async function importOne<K extends ContentType>(type: K, slug: string, data: ContentData[K]) {
      if (await exists(tx, type, slug)) skipped.push(key(type, slug));
      else imported.add(key(type, await insertPublished(tx, type, data)));
    }

    for (const type of singleTypes) {
      const importSingle = async <K extends SingleType>(single: K) =>
        importOne(single, "principal", withLibraryIds(single, fileSingles[single] as ContentData[K], assetId));
      await importSingle(type);
    }
    for (const project of fileProjects) await importOne("proyecto", project.slug, projectData(project, assetId));
    for (const product of productData(assetId)) await importOne("producto", product.slug, product);
    for (const article of articleData(assetId)) await importOne("articulo", article.slug, article);
    for (const course of courseData(assetId)) await importOne("curso", course.slug, course);

    // Los videos no tienen dirección propia: solo se importan si el CMS todavía no tiene ninguno.
    const videos = videoData();
    if (videos.length > 0 && (await hasEntries(tx, "video"))) {
      skipped.push(...videos.map(({ titulo }) => key("video", titulo)));
    } else {
      for (const video of videos) imported.add(key("video", await insertPublished(tx, "video", video)));
    }

    /* Comprobación: lo importado se lee como lo lee el sitio y se compara con los archivos. */

    for (const type of singleTypes) {
      if (!imported.has(key(type, "principal"))) continue;
      const [entry] = await readPublishedEntries(tx, type);
      assertSame(type, entry?.data, toPublicData(type, fileSingles[type] as ContentData[typeof type], fileSource));
    }

    const projects = await readPublishedProjects(tx);
    for (const project of fileProjects) {
      if (!imported.has(key("proyecto", project.slug))) continue;
      assertSame(project.slug, projects.find((item) => item.slug === project.slug), toProject(project));
    }

    // Si todos son nuevos, también deben conservar el orden.
    if (fileProjects.every(({ slug }) => imported.has(key("proyecto", slug))) && projects.length === fileProjects.length) {
      assertSame("El orden de los proyectos", projects.map(({ slug }) => slug), fileProjects.map(({ slug }) => slug));
    }

    /** Compara los contenidos importados de una colección con los de sus archivos. */
    function compare<T extends { slug: string }>(type: ContentType, actual: T[], expected: T[]) {
      for (const item of expected) {
        if (!imported.has(key(type, item.slug))) continue;
        assertSame(item.slug, actual.find(({ slug }) => slug === item.slug), item);
      }
    }
    compare("producto", (await readPublishedEntries(tx, "producto")).map(toProduct), getFileProducts());
    compare("curso", (await readPublishedEntries(tx, "curso")).map(toCourse), getFileCourses());

    // El número de capítulo depende del orden, que pudo cambiar en el CMS: se compara aparte.
    const chapters = (await readPublishedEntries(tx, "articulo")).map((entry, i) => toChapter(entry, i + 1));
    const fileChapters = getFileChapters();
    const allChapters = fileChapters.every(({ slug }) => imported.has(key("articulo", slug)));
    compare(
      "articulo",
      allChapters ? chapters : chapters.map((chapter) => ({ ...chapter, number: 0 })),
      allChapters ? fileChapters : fileChapters.map((chapter) => ({ ...chapter, number: 0 })),
    );

    if (videos.length > 0 && [...imported].some((item) => item.startsWith("video/"))) {
      const withoutSlug = (list: ReturnType<typeof getFileVideos>) => list.map((video) => ({ ...video, slug: "" }));
      const actual = (await readPublishedEntries(tx, "video")).map(toVideo);
      assertSame("videos", withoutSlug(actual), withoutSlug(getFileVideos()));
    }

    return { media: created, imported: [...imported], skipped };
  });
}
