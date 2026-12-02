import type { Metadata } from "next";

import { PrivateNotFound } from "@/components/layout/private-not-found";

export const metadata: Metadata = { title: "No encontrado" };

export default function NotFound() {
  return <PrivateNotFound home="/referidos/panel" label="Volver a sus recomendaciones" />;
}
