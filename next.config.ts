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
    return ["/admin/:path*", "/acceso/:path*", "/vista-previa/:path*", "/mi-team-energy/:path*", "/api/:path*"].map((source) => ({ source, headers: security }));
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
