import type { NextConfig } from "next";

/**
 * Dirección del almacén público de Vercel Blob (fotos del CMS), sacada de su
 * clave: vercel_blob_rw_<almacén>_<secreto>. Así el optimizador de imágenes no
 * sirve fotos de otros almacenes.
 */
function publicBlobImages() {
  const store = process.env.PUBLIC_BLOB_READ_WRITE_TOKEN?.split("_")[3]?.toLowerCase();
  if (!store || !/^[a-z0-9]+$/.test(store)) return [];
  return [
    { protocol: "https" as const, hostname: `${store}.public.blob.vercel-storage.com`, pathname: "/medios/**", search: "" },
  ];
}

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  images: { remotePatterns: publicBlobImages() },
  partialPrefetching: true,
  // Los capítulos y los productos se leen del disco: que viajen con el servidor.
  outputFileTracingIncludes: {
    "/academia/*": ["./content/academia/*.md"],
    "/catalogo/*": ["./content/catalogo/*.md"],
  },
  experimental: {
    serverActions: {
      // Facturas adjuntas: 4 MB (MAX_BILL_BYTES) más el resto del formulario.
      // Vercel rechaza solicitudes de más de 4,5 MB, así que no conviene subirlo.
      bodySizeLimit: 4_300_000,
    },
  },
  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "same-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      {
        key: "Content-Security-Policy",
        value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
      },
    ];
    // Páginas privadas y API: no se pueden mostrar dentro de otro sitio ni aparecer en buscadores.
    const privatePaths = [
      "/admin/:path*",
      "/acceso/:path*",
      "/vista-previa/:path*",
      "/mi-team-energy/:path*",
      "/referidos/panel",
      "/referidos/cuenta",
      "/api/:path*",
    ];
    return [
      ...privatePaths.map((source) => ({ source, headers: security })),
      // Archivos de los clientes: nunca pueden ejecutar nada en nuestro dominio. Va al final, y aquí y no en
      // la ruta, porque esta configuración reemplaza el mismo encabezado de la ruta.
      {
        source: "/api/v1/files/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; sandbox",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
