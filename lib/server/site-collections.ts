import "server-only";

import { buildChapter, getFileChapters, type Chapter } from "@/lib/academia";
import type { BillPair } from "@/lib/bill-comparison";
import { getFileProducts, type Product } from "@/lib/catalog";
import { getFileCourses, type Course } from "@/lib/courses";
import { buildResult, getFileResults, type Result } from "@/lib/results";
import { getFileVideos, type Video } from "@/lib/videos";
import { youtubeId } from "@/lib/youtube";

import { getProjects } from "./public-projects";
import { getCmsEntries, getRedirect, usesCms, type PublicData, type PublicEntry } from "./site-content";

// Colecciones del sitio. Cada función usa el CMS o los archivos, nunca los dos.
// Las funciones to… también arman la vista previa, así que aceptan borradores
// incompletos. Los contenidos publicados siempre están completos.

/** Los campos opcionales vacíos no se muestran. */
const optional = <T>(value: T | "" | null): T | undefined => (value === "" || value === null ? undefined : value);

/* ---------- Productos ---------- */

export function toProduct({ slug, data }: PublicEntry<"producto">): Product {
  const { texto, fotos, destacado, precio, nota_fotos, ...rest } = data;
  return {
    ...rest,
    slug,
    publicado: true,
    destacado: destacado.valor ? destacado : undefined,
    precio: optional(precio),
    nota_fotos: optional(nota_fotos),
    fotos: fotos.flatMap(({ foto }) => (foto ? [{ archivo: foto.src, descripcion: foto.alt }] : [])),
    body: texto,
  };
}

export async function getProducts(): Promise<Product[]> {
  return usesCms() ? (await getCmsEntries("producto")).map(toProduct) : getFileProducts();
}

/* ---------- Academia ---------- */

export function toChapter({ slug, data }: PublicEntry<"articulo">, number: number): Chapter {
  return buildChapter({
    number,
    slug,
    title: data.titulo,
    summary: data.resumen,
    reviewed: data.revisado,
    diagram: optional(data.diagrama),
    sources: data.fuentes,
    body: data.texto,
  });
}

/** Artículos en orden. En el CMS, el número de capítulo es su lugar en la lista. */
export async function getChapters(): Promise<Chapter[]> {
  return usesCms()
    ? (await getCmsEntries("articulo")).map((entry, index) => toChapter(entry, index + 1))
    : getFileChapters();
}

export function toVideo({ slug, data }: PublicEntry<"video">): Video {
  return { ...data, publicado: true, slug, youtubeId: youtubeId(data.youtube) ?? "" };
}

export async function getVideos(): Promise<Video[]> {
  return usesCms() ? (await getCmsEntries("video")).map(toVideo) : getFileVideos();
}

export function toCourse({ slug, data }: PublicEntry<"curso">): Course {
  const { texto, fin, cupos, precio, modalidad, inscripciones, ...rest } = data;
  return {
    ...rest,
    slug,
    publicado: true,
    modalidad: modalidad || "Presencial",
    inscripciones: inscripciones || "cerradas",
    fin: optional(fin),
    cupos: optional(cupos),
    precio: optional(precio),
    body: texto,
    example: false,
  };
}

export async function getCourses(): Promise<Course[]> {
  return usesCms() ? (await getCmsEntries("curso")).map(toCourse) : getFileCourses();
}

/* ---------- Facturas antes y después ---------- */

type ResultData = PublicData["resultado"];

const isComplete = (pair: ResultData["comparaciones"][number]): pair is typeof pair & BillPair =>
  [pair.antes, pair.despues].every((bill) => bill.desde && bill.hasta && bill.kwh !== null && bill.valor !== null);

/** `undefined` si todavía no hay facturas completas para comparar. */
export function toResult({ slug, data }: PublicEntry<"resultado">): Result | undefined {
  // Un porcentaje no se puede calcular si la factura de antes está en 0.
  const pairs = data.comparaciones.filter(isComplete).filter(({ antes }) => antes.kwh > 0 && antes.valor > 0);
  if (pairs.length === 0) return undefined;
  return buildResult(
    {
      slug,
      body: data.texto,
      titulo: data.titulo,
      proyecto: optional(data.proyecto),
      inicio_operacion: data.inicio_operacion,
      comparaciones: pairs,
      soportes: data.soportes.flatMap(({ foto }) => (foto ? [{ archivo: foto.src, descripcion: foto.alt }] : [])),
      revisado: data.revisado,
    },
    false,
  );
}

/** Dirección actual de un proyecto visible, aunque haya cambiado. */
export async function currentProject(slug: string | undefined) {
  if (!slug) return undefined;
  const projects = await getProjects();
  const bySlug = (value: string | null) => projects.find((project) => project.slug === value);
  return bySlug(slug) ?? bySlug(await getRedirect("proyecto", slug));
}

export async function getResults(): Promise<Result[]> {
  const results = usesCms()
    ? (await getCmsEntries("resultado")).flatMap((entry) => toResult(entry) ?? [])
    : getFileResults();
  return Promise.all(
    results.map(async (result) => ({ ...result, proyecto: (await currentProject(result.proyecto))?.slug })),
  );
}

/* ---------- Noticias y testimonios: solo existen en el CMS ---------- */

export type News = PublicEntry<"noticia">;
export type Testimonial = PublicEntry<"testimonio">;

/** De la más reciente a la más antigua. */
export async function getNews(): Promise<News[]> {
  if (!usesCms()) return [];
  return (await getCmsEntries("noticia")).toSorted((a, b) => b.data.fecha.localeCompare(a.data.fecha));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  return usesCms() ? getCmsEntries("testimonio") : [];
}
