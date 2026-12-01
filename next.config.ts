import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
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
