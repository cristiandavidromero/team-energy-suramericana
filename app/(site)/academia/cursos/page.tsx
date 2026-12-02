import type { Metadata } from "next";

import { CoursesView } from "@/components/courses/courses-view";
import { cachedToday } from "@/lib/courses";
import { pageMetadata } from "@/lib/page-metadata";
import { getCourses } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/academia/cursos", (await getSection("pagina_academia")).cursos.buscadores);
}

export default async function CoursesPage() {
  const [courses, today, { cursos }, company] = await Promise.all([
    getCourses(),
    cachedToday(),
    getSection("pagina_academia"),
    getSection("empresa"),
  ]);
  return <CoursesView content={cursos} courses={courses} today={today} company={company} />;
}
