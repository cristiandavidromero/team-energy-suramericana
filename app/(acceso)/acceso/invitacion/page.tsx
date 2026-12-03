import type { Metadata } from "next";

import { AcceptInvitationForm } from "@/components/access/password-forms";

export const metadata: Metadata = { title: "Crear mi usuario" };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Crear mi usuario</h1>
      <AcceptInvitationForm />
    </>
  );
}
