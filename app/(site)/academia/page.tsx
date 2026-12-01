import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { academyPage, articlesPage, coursesPage, videosPage } from "@/content/academy";
import { getChapters } from "@/lib/academia";
import { getCourses } from "@/lib/courses";
import { getVideos } from "@/lib/videos";

export const metadata: Metadata = {
  alternates: { canonical: "/academia" },
  title: academyPage.title,
  description: academyPage.description,
};

export default function AcademyPage() {
  const areas = [
    {
      href: "/academia/videos",
      title: videosPage.title,
      lead: videosPage.lead,
      empty: videosPage.empty,
      items: getVideos().map((video) => ({ href: `/academia/videos#${video.slug}`, label: video.titulo })),
    },
    {
      href: "/academia/articulos",
      title: articlesPage.title,
      lead: articlesPage.lead,
      empty: articlesPage.empty,
      items: getChapters().map((chapter) => ({
        href: `/academia/articulos/${chapter.slug}`,
        label: chapter.title,
      })),
    },
    {
      href: "/academia/cursos",
      title: coursesPage.title,
      lead: coursesPage.lead,
      empty: coursesPage.empty,
      items: getCourses()
        .filter((course) => !course.example)
        .map((course) => ({ href: `/academia/cursos/${course.slug}`, label: course.nombre })),
    },
  ];

  return (
    <>
      <PageHeader
        title={academyPage.title}
        lead={academyPage.lead}
        crumbs={[{ label: "Inicio", href: "/" }, { label: "Academia" }]}
      />

      <section aria-label="Secciones de la Academia">
        <Container size="wide">
          <ul className="divide-y divide-border">
            {areas.map((area) => (
              <li key={area.href} className="grid gap-8 py-14 lg:grid-cols-12 lg:gap-10 lg:py-20">
                <div className="lg:col-span-7">
                  <h2 className="text-headline">
                    <Link href={area.href} className="transition-colors hover:text-sun-300">
                      {area.title}
                    </Link>
                  </h2>
                  <p className="mt-5 max-w-xl text-lead text-muted-foreground">{area.lead}</p>
                </div>
                <div className="lg:col-span-5">
                  {area.items.length > 0 ? (
                    <ul className="divide-y divide-border border-y border-border">
                      {area.items.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            className="block py-4 text-lg font-medium transition-colors hover:text-sun-300"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="border-t border-border pt-4 leading-relaxed text-muted-foreground">
                      {area.empty}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
