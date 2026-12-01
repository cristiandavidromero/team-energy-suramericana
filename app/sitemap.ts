import type { MetadataRoute } from "next";

import { getChapters } from "@/lib/academia";
import { getProducts } from "@/lib/catalog";
import { getCourses } from "@/lib/courses";
import { getResults } from "@/lib/results";
import { getVideos } from "@/lib/videos";
import { getProjects } from "@/lib/server/public-projects";
import { siteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getProjects();
  // El ejemplo de desarrollo no cuenta: la página solo existe con casos reales.
  const hasResults = getResults().some((result) => !result.example);
  const pages = [
    { path: "", priority: 1 },
    { path: "/soluciones", priority: 0.9 },
    { path: "/catalogo", priority: 0.9 },
    { path: "/proyectos", priority: 0.9 },
    { path: "/academia", priority: 0.8 },
    { path: "/academia/articulos", priority: 0.8 },
    { path: "/academia/cursos", priority: 0.8 },
    ...(getVideos().length > 0 ? [{ path: "/academia/videos", priority: 0.7 }] : []),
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
    ...getProducts().map((product) => ({
      url: `${siteUrl}/catalogo/${product.slug}`,
      lastModified: product.revisado,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...getCourses()
      .filter((course) => !course.example)
      .map((course) => ({
        url: `${siteUrl}/academia/cursos/${course.slug}`,
        lastModified: course.revisado,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ...getChapters().map((chapter) => ({
      url: `${siteUrl}/academia/articulos/${chapter.slug}`,
      lastModified: chapter.reviewed,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
