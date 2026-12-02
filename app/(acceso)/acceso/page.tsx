import type { Metadata } from "next";

import { LoginForm } from "@/components/access/login-form";

export const metadata: Metadata = { title: "Ingresar" };

export default function Page() {
  return (
    <>
      <h1 className="mb-8 font-heading text-3xl font-bold tracking-tight">Ingresar</h1>
      <LoginForm />
    </>
  );
}
