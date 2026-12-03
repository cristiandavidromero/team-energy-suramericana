"use client";

import { useState } from "react";
import Link from "next/link";

import { mustActivateSecondFactorAction } from "@/app/(acceso)/acceso/actions";
import { Button } from "@/components/ui/button";
import { authPost } from "@/lib/auth-request";

import { FormError, formText, SubmitButton, TextField } from "./form-parts";
import { TwoFactorSetup, type Setup } from "./two-factor-setup";

type Step = "contrasena" | "codigo" | "recuperacion";

/** Ingreso en dos pasos: contraseña y, después, código de la aplicación o de recuperación. */
export function LoginForm() {
  const [step, setStep] = useState<Step>("contrasena");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [setup, setSetup] = useState<Setup>();

  function goTo(next: Step) {
    setError(undefined);
    setStep(next);
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);

    if (step === "contrasena") {
      const result = await authPost<{ twoFactorRedirect?: boolean }>("/sign-in/email", {
        email: formText(form, "correo").trim(),
        password: formText(form, "contrasena"),
      });
      if (!result.ok) {
        setError(result.message);
      } else if (result.data.twoFactorRedirect) {
        goTo("codigo");
      } else {
        // Si debe activar el segundo factor, el código QR sale aquí mismo, sin pedir otra vez la contraseña.
        const password = formText(form, "contrasena");
        if (await mustActivateSecondFactorAction().catch(() => false)) {
          const enabled = await authPost<Setup>("/two-factor/enable", { password });
          if (enabled.ok) {
            setSetup(enabled.data);
            setPending(false);
            return;
          }
        }
        // El servidor decide: portal, panel o activar el segundo factor.
        window.location.replace("/acceso/entrar");
        return;
      }
    } else {
      const code = formText(form, "codigo").trim();
      const result =
        step === "codigo"
          ? await authPost("/two-factor/verify-totp", { code: code.replace(/\s/g, "") })
          : await authPost("/two-factor/verify-backup-code", { code });
      if (result.ok) {
        // Carga completa, para no reutilizar páginas de otra sesión.
        window.location.replace("/acceso/entrar");
        return;
      }
      setError(result.message);
    }
    setPending(false);
  }

  if (setup) return <TwoFactorSetup initial={setup} />;

  if (step === "contrasena") {
    return (
      <form onSubmit={submit} className="flex flex-col gap-6">
        <FormError message={error} />
        <TextField label="Correo electrónico" name="correo" type="email" autoComplete="username" spellCheck={false} />
        <TextField label="Contraseña" name="contrasena" type="password" autoComplete="current-password" />
        <SubmitButton pending={pending}>Ingresar</SubmitButton>
        <Link href="/acceso/recuperar" className="text-center text-sm underline underline-offset-4 hover:text-sun-300">
          Olvidé mi contraseña
        </Link>
      </form>
    );
  }

  return (
    <form key={step} onSubmit={submit} className="flex flex-col gap-6">
      <FormError message={error} />
      {step === "codigo" ? (
        <TextField
          label="Código de verificación"
          help="Escriba los 6 números que muestra su aplicación."
          name="codigo"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          autoFocus
        />
      ) : (
        <TextField
          label="Código de recuperación"
          help="Cada código sirve una sola vez."
          name="codigo"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
      )}
      <SubmitButton pending={pending}>Verificar</SubmitButton>
      <div className="flex flex-col gap-2">
        <Button type="button" variant="ghost" onClick={() => goTo(step === "codigo" ? "recuperacion" : "codigo")}>
          {step === "codigo" ? "Usar un código de recuperación" : "Usar el código de la aplicación"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => goTo("contrasena")}>
          Volver
        </Button>
      </div>
    </form>
  );
}
