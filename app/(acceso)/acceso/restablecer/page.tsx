import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/access/password-forms";

export const metadata: Metadata = { title: "Crear una contraseña nueva" };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Crear una contraseña nueva</h1>
      <ResetPasswordForm />
    </>
  );
}
