import type { MetadataRoute } from "next";

import { projects } from "@/content/projects";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = [
    { path: "", priority: 1 },
    { path: "/soluciones", priority: 0.9 },
    { path: "/proyectos", priority: 0.9 },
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
  ];
}
