"use client";

import { useMemo, useState } from "react";
import { encode } from "uqr";

import { Button } from "@/components/ui/button";
import { authPost } from "@/lib/auth-request";

import { BackupCodes } from "./backup-codes";
import { FormError, formText, SubmitButton, TextField } from "./form-parts";

export type Setup = { totpURI: string; backupCodes: string[] };

/** Activa la verificación en dos pasos: contraseña, código QR y códigos de recuperación. */
export function TwoFactorSetup({ initial }: { initial?: Setup } = {}) {
  const [setup, setSetup] = useState<Setup | undefined>(initial);
  const [active, setActive] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    if (!setup) {
      const result = await authPost<Setup>("/two-factor/enable", { password: formText(form, "contrasena") });
      if (result.ok) setSetup(result.data);
      else setError(result.message);
    } else {
      const code = formText(form, "codigo").replace(/\s/g, "");
      const result = await authPost("/two-factor/verify-totp", { code });
      if (result.ok) setActive(true);
      else setError(result.message);
    }
    setPending(false);
  }

  if (setup && active) {
    return (
      <div role="status" className="flex flex-col gap-6">
        <h2 className="text-title">Guarde sus códigos de recuperación</h2>
        <BackupCodes codes={setup.backupCodes} />
        <Button size="lg" onClick={() => window.location.replace("/acceso/entrar")}>
          Ya los guardé. Continuar
        </Button>
      </div>
    );
  }

  if (!setup) {
    return (
      <form key="contrasena" onSubmit={submit} className="flex flex-col gap-6">
        <FormError message={error} />
        <p className="leading-relaxed text-muted-foreground">
          Necesita una aplicación de verificación en su celular, como Google Authenticator o Microsoft
          Authenticator. Escriba su contraseña y pulse Continuar para ver el código QR.
        </p>
        <TextField label="Contraseña" name="contrasena" type="password" autoComplete="current-password" />
        <SubmitButton pending={pending}>Continuar</SubmitButton>
      </form>
    );
  }

  return (
    <form key="codigo" onSubmit={submit} className="flex flex-col gap-6">
      <FormError message={error} />
      <h2 className="text-title">Active la verificación en dos pasos</h2>
      <p className="leading-relaxed text-muted-foreground">
        Abra Google Authenticator o Microsoft Authenticator en su celular, agregue una cuenta, escanee este código y
        escriba los 6 números que aparecen.
      </p>
      <QrCode value={setup.totpURI} />
      <details className="text-sm">
        <summary className="cursor-pointer underline underline-offset-4">No puedo escanear el código</summary>
        <p className="mt-3 text-muted-foreground">Escriba esta clave en la aplicación. No la comparta.</p>
        <p translate="no" className="mt-2 rounded-md bg-card p-3 font-mono break-all">
          {new URL(setup.totpURI).searchParams.get("secret")}
        </p>
      </details>
      <TextField
        label="Código de verificación"
        name="codigo"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={7}
      />
      <SubmitButton pending={pending}>Activar</SubmitButton>
    </form>
  );
}

/** Se dibuja en el navegador: la clave no se envía a ningún otro servicio. */
function QrCode({ value }: { value: string }) {
  const { size, path } = useMemo(() => {
    const qr = encode(value, { border: 2 });
    const cells = qr.data.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : [])));
    return { size: qr.size, path: cells.join("") };
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Código QR para la aplicación de verificación"
      shapeRendering="crispEdges"
      className="mx-auto w-full max-w-60 rounded-md bg-[#ffffff]"
    >
      <path d={path} className="fill-black" />
    </svg>
  );
}
