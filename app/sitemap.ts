import type { MetadataRoute } from "next";

import { getProjects } from "@/lib/server/public-projects";
import { getChapters, getCourses, getNews, getProducts, getResults, getVideos } from "@/lib/server/site-collections";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, products, courses, chapters, videos, results, news] = await Promise.all([
    getProjects(),
    getProducts(),
    getCourses(),
    getChapters(),
    getVideos(),
    getResults(),
    getNews(),
  ]);
  // El ejemplo de desarrollo no cuenta: la página solo existe con casos reales.
  const hasResults = results.some((result) => !result.example);
  const pages = [
    { path: "", priority: 1 },
    { path: "/soluciones", priority: 0.9 },
    { path: "/catalogo", priority: 0.9 },
    { path: "/proyectos", priority: 0.9 },
    { path: "/academia", priority: 0.8 },
    { path: "/academia/articulos", priority: 0.8 },
    { path: "/academia/cursos", priority: 0.8 },
    ...(videos.length > 0 ? [{ path: "/academia/videos", priority: 0.7 }] : []),
    ...(news.length > 0 ? [{ path: "/noticias", priority: 0.7 }] : []),
    ...(hasResults ? [{ path: "/resultados", priority: 0.8 }] : []),
    { path: "/nosotros", priority: 0.7 },
    { path: "/contacto", priority: 0.8 },
  ];

  return [
    ...pages.map(({ path, priority }) => ({
      url: `${siteUrl}${path}`,
      changeFrequency: "monthly" as const,
      priority,
    })),
    ...projects.map((p) => ({
      url: `${siteUrl}/proyectos/${p.slug}`,
      changeFrequency: "monthly" as const,
      priority: p.featured ? 0.7 : 0.5,
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/catalogo/${product.slug}`,
      lastModified: product.revisado,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...courses
      .filter((course) => !course.example)
      .map((course) => ({
        url: `${siteUrl}/academia/cursos/${course.slug}`,
        lastModified: course.revisado,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ...chapters.map((chapter) => ({
      url: `${siteUrl}/academia/articulos/${chapter.slug}`,
      lastModified: chapter.reviewed,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...news.map(({ slug, data }) => ({
      url: `${siteUrl}/noticias/${slug}`,
      lastModified: data.fecha,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
  ];
}
