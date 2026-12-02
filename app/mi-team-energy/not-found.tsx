import type { Metadata } from "next";

import { PrivateNotFound } from "@/components/layout/private-not-found";

export const metadata: Metadata = { title: "No encontrado" };

export default function NotFound() {
  return <PrivateNotFound home="/mi-team-energy" label="Volver a sus proyectos" />;
}
