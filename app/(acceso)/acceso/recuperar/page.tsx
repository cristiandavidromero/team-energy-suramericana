import type { Metadata } from "next";

import { RequestResetForm } from "@/components/access/password-forms";

export const metadata: Metadata = { title: "Recuperar el acceso" };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Recuperar el acceso</h1>
      <RequestResetForm />
    </>
  );
}
