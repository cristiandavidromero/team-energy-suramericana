import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, permanentRedirect } from "next/navigation";

import { courseCrumbs, CourseView } from "@/components/courses/course-view";
import { PageHeader } from "@/components/primitives/page-header";
import { cachedToday, isOpen, type Course } from "@/lib/courses";
import { getCourses } from "@/lib/server/site-collections";
import { getRedirect, getSection } from "@/lib/server/site-content";

type Props = PageProps<"/academia/cursos/[slug]">;

// Cache Components exige al menos una ruta: si no hay cursos, se usa una que responde "no encontrado".
export async function generateStaticParams() {
  const params = (await getCourses()).map((course) => ({ slug: course.slug }));
  return params.length > 0 ? params : [{ slug: "sin-cursos" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const course = (await getCourses()).find((item) => item.slug === slug);
  if (!course) return {};
  return {
    title: course.nombre,
    description: course.resumen,
    alternates: { canonical: `/academia/cursos/${course.slug}` },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default async function CoursePage({ params }: Props) {
  // Todos los datos se leen aquí, antes de conocer la dirección (ver /proyectos/[slug]).
  // La fecha también: sin ella, un curso cerrado podría verse abierto.
  const [courses, today, { cursos }, company] = await Promise.all([
    getCourses(),
    cachedToday(),
    getSection("pagina_academia"),
    getSection("empresa"),
  ]);

  return (
    <Suspense fallback={<PageHeader title="Cargando curso…" crumbs={courseCrumbs} />}>
      <CourseDetail
        params={params}
        courses={courses}
        today={today}
        enrollment={cursos.preinscripcion}
        company={company}
      />
    </Suspense>
  );
}

type CourseDetailProps = Pick<Props, "params"> &
  Omit<React.ComponentProps<typeof CourseView>, "course" | "open"> & { courses: Course[]; today: string };

async function CourseDetail({ params, courses, today, ...view }: CourseDetailProps) {
  const { slug } = await params;
  const course = courses.find((item) => item.slug === slug);
  if (!course) {
    const current = await getRedirect("curso", slug);
    if (current) permanentRedirect(`/academia/cursos/${current}`);
    notFound();
  }
  return <CourseView course={course} open={isOpen(course, today)} {...view} />;
}
