import type { Metadata } from "next";
import Link from "next/link";

import { ExampleNotice, exampleText } from "@/components/content/example-notice";
import { TrainingForm } from "@/components/courses/training-form";
import { PageHeader } from "@/components/primitives/page-header";
import { Section, SectionHeader } from "@/components/primitives/section";
import { buttonVariants } from "@/components/ui/button";
import { formatCoursePrice } from "@/lib/course-format";
import { cachedToday, isOpen, type Course } from "@/lib/courses";
import { pageMetadata } from "@/lib/page-metadata";
import { getCourses } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/academia/cursos", (await getSection("pagina_academia")).cursos.buscadores);
}

export default async function CoursesPage() {
  const [courses, today, { cursos: content }, company] = await Promise.all([
    getCourses(),
    cachedToday(),
    getSection("pagina_academia"),
    getSection("empresa"),
  ]);

  return (
    <>
      <PageHeader
        title={content.titulo}
        lead={content.texto}
        crumbs={[
          { label: "Inicio", href: "/" },
          { label: "Academia", href: "/academia" },
          { label: "Cursos y capacitaciones" },
        ]}
      />

      <Section aria-label="Cursos">
        {courses.some((course) => course.example) && (
          <ExampleNotice>{exampleText.curso}</ExampleNotice>
        )}
        {courses.length > 0 ? (
          <ul className="divide-y divide-border border-y border-border">
            {courses.map((course) => (
              <li key={course.slug}>
                <CourseRow course={course} open={isOpen(course, today)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-2xl text-lead">{content.vacio}</p>
        )}
      </Section>

      <Section id="solicitar" tone="paper" aria-labelledby="solicitar-titulo">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-10">
          <SectionHeader
            id="solicitar-titulo"
            title={content.solicitud.titulo}
            lead={content.solicitud.texto}
            className="lg:col-span-5"
          />
          <div className="lg:col-span-7">
            <TrainingForm company={company} />
          </div>
        </div>
      </Section>
    </>
  );
}

const dayFormat = new Intl.DateTimeFormat("es-CO", { day: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("es-CO", { month: "long", year: "numeric", timeZone: "UTC" });

/** Fila de agenda: el día de inicio es lo primero que se ve. */
function CourseRow({ course, open }: { course: Course; open: boolean }) {
  const start = new Date(`${course.inicio}T00:00:00Z`);
  const href = `/academia/cursos/${course.slug}`;
  const facts = [
    { label: "Modalidad", value: course.modalidad },
    { label: "Duración", value: course.duracion },
    { label: "Precio", value: formatCoursePrice(course.precio) },
  ];

  return (
    <article className="grid gap-8 py-10 md:grid-cols-[11rem_1fr] lg:grid-cols-[13rem_1fr_auto] lg:items-center lg:gap-12 lg:py-14">
      <p>
        <span className="block text-sm text-muted-foreground">Empieza</span>
        <time dateTime={course.inicio} className="mt-1 block">
          <span
            data-numeric
            className="block font-heading text-7xl leading-none font-extrabold tracking-[-0.03em] text-sun-500 [font-stretch:115%]"
          >
            {dayFormat.format(start)}
          </span>{" "}
          <span className="mt-2 block">{monthFormat.format(start)}</span>
        </time>
      </p>

      <div>
        <h2 className="text-title sm:text-[2rem]">
          <Link href={href} className="transition-colors hover:text-sun-300">
            {course.nombre}
          </Link>
        </h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground">{course.resumen}</p>
        <dl className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-3">
          {facts.map((fact) => (
            <div key={fact.label}>
              <dt className="text-sm text-muted-foreground">{fact.label}</dt>
              <dd className="font-medium">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="md:col-start-2 lg:col-start-auto">
        <Link
          href={open ? `${href}#preinscripcion` : href}
          aria-label={open ? `Preinscribirse en ${course.nombre}` : `Ver el curso ${course.nombre}`}
          className={buttonVariants({ variant: open ? "default" : "outline", size: "lg" })}
        >
          {open ? "Preinscribirse" : "Ver el curso"}
        </Link>
        {!open && <p className="mt-3 text-sm text-muted-foreground">Inscripciones cerradas</p>}
      </div>
    </article>
  );
}
