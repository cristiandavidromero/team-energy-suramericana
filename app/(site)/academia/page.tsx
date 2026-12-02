import type { Metadata } from "next";

import { AcademyView } from "@/components/academia/academy-view";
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
  return <AcademyView content={content} videos={videos} chapters={chapters} courses={courses} />;
}
