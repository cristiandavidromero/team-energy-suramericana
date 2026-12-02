import type { Metadata } from "next";

import { NotFoundContent } from "@/components/layout/not-found-content";

export const metadata: Metadata = { title: "Página no encontrada" };

/** `notFound()` dentro del sitio: el marco ya lo pone app/(site)/layout.tsx. */
export default function NotFound() {
  return <NotFoundContent />;
}
