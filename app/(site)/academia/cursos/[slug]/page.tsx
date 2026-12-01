import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { courseCrumbs, CourseView } from "@/components/courses/course-view";
import { PageHeader } from "@/components/primitives/page-header";
import { cachedToday, isOpen } from "@/lib/courses";
import { getCourses } from "@/lib/server/site-collections";
import { getRedirect, getSection } from "@/lib/server/site-content";

type Props = PageProps<"/academia/cursos/[slug]">;

const findCourse = async (slug: string) => (await getCourses()).find((course) => course.slug === slug);

// Cache Components exige al menos una ruta: si no hay cursos, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getCourses()).map((course) => ({ slug: course.slug }));
  return params.length > 0 ? params : [{ slug: "sin-cursos" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const course = await findCourse((await params).slug);
  if (!course) return {};
  return {
    title: course.nombre,
    description: course.resumen,
    alternates: { canonical: `/academia/cursos/${course.slug}` },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default async function CoursePage({ params }: Props) {
  // No la quite: hace que la plantilla venza con los cursos (ver /proyectos/[slug]).
  await getCourses();

  return (
    <Suspense fallback={<PageHeader title="Cargando curso…" crumbs={courseCrumbs} />}>
      <CourseDetail params={params} />
    </Suspense>
  );
}

async function CourseDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const course = await findCourse(slug);
  if (!course) {
    const current = await getRedirect("curso", slug);
    if (current) permanentRedirect(`/academia/cursos/${current}`);
    notFound();
  }
  const [today, { cursos }, company] = await Promise.all([
    cachedToday(),
    getSection("pagina_academia"),
    getSection("empresa"),
  ]);
  return (
    <CourseView course={course} open={isOpen(course, today)} enrollment={cursos.preinscripcion} company={company} />
  );
}
