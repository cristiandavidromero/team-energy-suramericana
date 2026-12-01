import type { Metadata } from "next";
import Link from "next/link";

import { Container } from "@/components/primitives/container";
import { PageHeader } from "@/components/primitives/page-header";
import { pageMetadata } from "@/lib/page-metadata";
import { getChapters, getCourses, getVideos } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata("/academia", (await getSection("pagina_academia")).portada.buscadores);
}

export default async function AcademyPage() {
  const [content, videos, chapters, courses] = await Promise.all([
    getSection("pagina_academia"),
    getVideos(),
    getChapters(),
    getCourses(),
  ]);
  const areas = [
    {
      href: "/academia/videos",
      content: content.videos,
      items: videos.map((video) => ({ href: `/academia/videos#${video.slug}`, label: video.titulo })),
    },
    {
      href: "/academia/articulos",
      content: content.articulos,
      items: chapters.map((chapter) => ({
        href: `/academia/articulos/${chapter.slug}`,
        label: chapter.title,
      })),
    },
    {
      href: "/academia/cursos",
      content: content.cursos,
      items: courses
        .filter((course) => !course.example)
        .map((course) => ({ href: `/academia/cursos/${course.slug}`, label: course.nombre })),
    },
  ];

  return (
    <>
      <PageHeader
        title={content.portada.titulo}
        lead={content.portada.texto}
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
                      {area.content.titulo}
                    </Link>
                  </h2>
                  <p className="mt-5 max-w-xl text-lead text-muted-foreground">{area.content.texto}</p>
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
                      {area.content.vacio}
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
