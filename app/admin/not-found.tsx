import type { Metadata } from "next";

import { PrivateNotFound } from "@/components/layout/private-not-found";

export const metadata: Metadata = { title: "No encontrado" };

export default function NotFound() {
  return <PrivateNotFound home="/admin" label="Volver al panel" />;
}
