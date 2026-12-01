import type { Metadata } from "next";

import { VideosView } from "@/components/academia/videos-view";
import { pageMetadata } from "@/lib/page-metadata";
import { getVideos } from "@/lib/server/site-collections";
import { getSection } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  const { videos: content } = await getSection("pagina_academia");
  return {
    ...pageMetadata("/academia/videos", content.buscadores),
    // Sin videos, la página no debe salir en los buscadores.
    robots: (await getVideos()).length === 0 ? { index: false } : undefined,
  };
}

export default async function VideosPage() {
  const [videos, { videos: content }] = await Promise.all([getVideos(), getSection("pagina_academia")]);
  return <VideosView content={content} videos={videos} />;
}
