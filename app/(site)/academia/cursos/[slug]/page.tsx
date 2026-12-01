import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ExampleNotice } from "@/components/content/example-notice";
import { MarkdownBody } from "@/components/content/markdown-body";
import { TrainingForm } from "@/components/courses/training-form";
import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { coursesPage } from "@/content/academy";
import { formatReviewed } from "@/lib/content-files";
import { formatCoursePrice, formatDateRange } from "@/lib/course-format";
import { cachedToday, getCourse, getCourses, isOpen } from "@/lib/courses";

const crumbs = [
  { label: "Inicio", href: "/" },
  { label: "Academia", href: "/academia" },
  { label: "Cursos y capacitaciones", href: "/academia/cursos" },
];

// Cache Components exige al menos una ruta: si no hay cursos, se usa una que responde "no encontrado".
export function generateStaticParams() {
  const params = getCourses().map((course) => ({ slug: course.slug }));
  return params.length > 0 ? params : [{ slug: "sin-cursos" }];
}

export async function generateMetadata({
  params,
}: PageProps<"/academia/cursos/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) return {};
  return {
    title: course.nombre,
    description: course.resumen,
    alternates: { canonical: `/academia/cursos/${course.slug}` },
  };
}

// Igual que las fichas de proyecto: prerenderizada, con Suspense para navegar al instante.
export default function CoursePage({ params }: PageProps<"/academia/cursos/[slug]">) {
  return (
    <Suspense fallback={<PageHeader title="Cargando curso…" crumbs={crumbs} />}>
      <CourseDetail params={params} />
    </Suspense>
  );
}

async function CourseDetail({ params }: { params: PageProps<"/academia/cursos/[slug]">["params"] }) {
  const { slug } = await params;
  const course = getCourse(slug);
  if (!course) notFound();

  const open = isOpen(course, await cachedToday());
  const { enrollment } = coursesPage;

  const facts = [
    { label: "Fechas", value: formatDateRange(course) },
    { label: "Horario", value: course.horario },
    { label: "Duración", value: course.duracion },
    { label: "Modalidad", value: course.modalidad },
    { label: "Lugar", value: course.lugar },
    ...(course.cupos ? [{ label: "Cupo total", value: String(course.cupos) }] : []),
    { label: "Precio", value: formatCoursePrice(course.precio) },
    {
      label: "Inscripciones",
      value: open ? `Abiertas hasta el ${formatReviewed(course.cierre)}` : "Cerradas",
    },
  ];
  const lists = [
    { title: "A quién va dirigido", items: course.dirigido_a },
    { title: "Requisitos", items: course.requisitos },
    { title: "Qué incluye", items: course.incluye },
  ].filter((group) => group.items.length > 0);

  return (
    <>
      <PageHeader
        title={course.nombre}
        lead={course.resumen}
        crumbs={[...crumbs, { label: course.nombre }]}
      >
        {open && (
          <a href="#preinscripcion" className={buttonVariants({ size: "lg", className: "mt-8" })}>
            Preinscribirse
          </a>
        )}
      </PageHeader>

      <Section aria-label="Información del curso">
        {course.example && <ExampleNotice>{coursesPage.example}</ExampleNotice>}
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <h2 className="text-title">Datos del curso</h2>
            <dl className="mt-6 divide-y divide-border border-y border-border">
              {facts.map((fact) => (
                <div key={fact.label} className="grid grid-cols-[7.5rem_1fr] gap-4 py-4">
                  <dt className="text-muted-foreground">{fact.label}</dt>
                  <dd className="font-medium">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-12 lg:col-span-6 lg:col-start-7">
            {course.temario.length > 0 && (
              <div>
                <h2 className="text-title">Temario</h2>
                <ol className="mt-6 list-decimal divide-y divide-border border-y border-border pl-8 marker:font-semibold marker:text-sun-500">
                  {course.temario.map((topic) => (
                    <li key={topic} className="py-4 pl-2">
                      {topic}
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {lists.map((group) => (
              <div key={group.title}>
                <h2 className="text-title">{group.title}</h2>
                <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 marker:text-sun-500">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
            {course.body && <MarkdownBody markdown={course.body} />}
          </div>
        </div>
        <p className="mt-12 text-sm text-muted-foreground">
          Información revisada el{" "}
          <time dateTime={course.revisado}>{formatReviewed(course.revisado)}</time>.
        </p>
      </Section>

      <Section id="preinscripcion" tone="paper" aria-labelledby="preinscripcion-titulo">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <SectionHeader
            id="preinscripcion-titulo"
            title={enrollment.title}
            lead={open ? enrollment.text : enrollment.closed}
            className="lg:col-span-5"
          />
          <div className="lg:col-span-7">
            {open ? (
              <TrainingForm key={course.slug} course={{ slug: course.slug, name: course.nombre }} />
            ) : (
              <Link
                href="/academia/cursos#solicitar"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Pedir información sobre otra fecha
              </Link>
            )}
          </div>
        </div>
      </Section>
    </>
  );
}
