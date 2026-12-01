"use client";

import { useState } from "react";
import { LogOutIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authPost } from "@/lib/auth-request";

export function SignOutButton({ className }: { className?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function signOut() {
    setPending(true);
    const result = await authPost("/sign-out");
    if (result.ok) {
      // Carga completa: borra de la memoria del navegador las páginas privadas visitadas.
      window.location.replace("/acceso");
      return;
    }
    setError("No se cerró la sesión. Intente de nuevo.");
    setPending(false);
  }

  return (
    <div className={className}>
      <Button variant="ghost" disabled={pending} onClick={signOut}>
        <LogOutIcon data-icon="inline-start" aria-hidden />
        {pending ? "Cerrando…" : "Cerrar sesión"}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
