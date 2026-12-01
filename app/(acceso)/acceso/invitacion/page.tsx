import type { Metadata } from "next";

import { AcceptInvitationForm } from "@/components/access/password-forms";

export const metadata: Metadata = { title: "Crear mi cuenta" };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Crear mi cuenta</h1>
      <AcceptInvitationForm />
    </>
  );
}
