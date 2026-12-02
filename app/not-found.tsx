import type { Metadata } from "next";

import { NotFoundContent } from "@/components/layout/not-found-content";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = { title: "Página no encontrada" };

/** Direcciones que no existen: fuera de las secciones, así que lleva el marco del sitio. */
export default function NotFound() {
  return (
    <SiteLayout>
      <NotFoundContent />
    </SiteLayout>
  );
}
