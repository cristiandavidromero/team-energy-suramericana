"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { acceptInvitationAction, checkInvitationAction } from "@/app/(acceso)/acceso/actions";
import { buttonVariants } from "@/components/ui/button";
import { authPost } from "@/lib/auth-request";
import { MAX_PASSWORD, MIN_PASSWORD, passwordSchema } from "@/lib/password-policy";

import { FormError, formText, SubmitButton, TextField, useLinkToken } from "./form-parts";

/** Pide el enlace para cambiar la contraseña. La respuesta es igual aunque el correo no tenga cuenta. */
export function RequestResetForm() {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = formText(new FormData(event.currentTarget), "correo").trim();
    setPending(true);
    setError(undefined);
    const result = await authPost("/request-password-reset", { email });
    if (result.ok) setSent(true);
    else setError(result.message);
    setPending(false);
  }

  if (sent) {
    return (
      <Done title="Revise su correo">
        Si el correo tiene una cuenta activa, recibirá un enlace que vence en 1 hora.
      </Done>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <FormError message={error} />
      <TextField label="Correo electrónico" name="correo" type="email" autoComplete="username" spellCheck={false} />
      <SubmitButton pending={pending}>Enviar enlace</SubmitButton>
      <Link href="/acceso" className="text-center text-sm underline underline-offset-4 hover:text-sun-300">
        Volver al ingreso
      </Link>
    </form>
  );
}

/** Cambia la contraseña con el enlace del correo. */
export function ResetPasswordForm() {
  const token = useLinkToken();
  const [done, setDone] = useState(false);
  const { error, pending, submit } = useNewPassword(async (password) => {
    const result = await authPost("/reset-password", { token, newPassword: password });
    if (!result.ok) return result.message;
    setDone(true);
    clearLink();
  });

  if (done) {
    return <Done title="Contraseña cambiada">Cerramos todas sus sesiones. Ingrese con la contraseña nueva.</Done>;
  }
  if (token === "") return <MissingLink />;
  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <FormError message={error} />
      <NewPasswordFields />
      <SubmitButton pending={pending || token === null}>Cambiar la contraseña</SubmitButton>
    </form>
  );
}

type LinkState = "revisando" | "valida" | "usada" | "no_valida" | { error: string };

/** Crea el usuario con el enlace del correo. El enlace sirve una sola vez. */
export function AcceptInvitationForm() {
  const token = useLinkToken();
  const [done, setDone] = useState(false);
  const [link, setLink] = useState<LinkState>("revisando");
  const [email, setEmail] = useState("");

  // Antes de mostrar el formulario, revisa que el enlace todavía sirva.
  useEffect(() => {
    if (!token) return;
    let active = true;
    checkInvitationAction(token).then(
      (result) => {
        if (!active) return;
        if (!result.ok) return setLink({ error: result.message });
        setLink(result.data.status);
        if (result.data.status === "valida") setEmail(result.data.email);
      },
      () => active && setLink({ error: "No hay conexión. Revise su internet y recargue la página." }),
    );
    return () => {
      active = false;
    };
  }, [token]);

  const { error, pending, submit } = useNewPassword(async (password, form) => {
    const result = await acceptInvitationAction({ token: token ?? "", name: formText(form, "nombre"), password });
    if (!result.ok) return result.message;
    setDone(true);
    clearLink();
  });

  if (done) {
    return <Done title="Su usuario está listo">Ingrese con su correo y su nueva contraseña.</Done>;
  }
  if (token === "") return <MissingLink />;
  if (link === "usada") {
    return (
      <Done title="Este usuario ya fue creado">
        El enlace ya se usó y no sirve otra vez. Ingrese con su correo y su contraseña. Si la olvidó, use «Olvidé mi
        contraseña» en el ingreso.
      </Done>
    );
  }
  if (link === "no_valida") {
    return (
      <Done title="El enlace ya no sirve">
        Venció o se anuló. Pida al administrador de Team Energy que cree su usuario de nuevo.
      </Done>
    );
  }
  if (typeof link === "object") return <Done title="No pudimos revisar el enlace">{link.error}</Done>;
  if (link === "revisando" || token === null) {
    return (
      <p role="status" className="text-muted-foreground">
        Revisando el enlace…
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      <FormError message={error} />
      {email && (
        <p className="text-muted-foreground">
          Usuario: <span className="font-medium break-all text-foreground">{email}</span>
        </p>
      )}
      <TextField label="Nombre completo" name="nombre" autoComplete="name" minLength={2} maxLength={80} />
      <NewPasswordFields />
      <SubmitButton pending={pending}>Crear mi usuario</SubmitButton>
    </form>
  );
}

/** Revisa la contraseña nueva y su confirmación antes de guardarla. */
export function useNewPassword(save: (password: string, form: FormData) => Promise<string | undefined>) {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = formText(form, "nueva");
    const parsed = passwordSchema.safeParse(password);
    setError(undefined);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    if (password !== formText(form, "confirmacion")) return setError("Las contraseñas no son iguales.");

    setPending(true);
    try {
      setError(await save(password, form));
    } catch {
      setError("No hay conexión. Revise su internet e intente de nuevo.");
    }
    setPending(false);
  }

  return { error, pending, submit };
}

export function NewPasswordFields() {
  return (
    <>
      <TextField
        label="Contraseña nueva"
        help={`Use al menos ${MIN_PASSWORD} caracteres. Una frase larga es fácil de recordar.`}
        name="nueva"
        type="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        maxLength={MAX_PASSWORD}
      />
      <TextField
        label="Repita la contraseña"
        name="confirmacion"
        type="password"
        autoComplete="new-password"
        maxLength={MAX_PASSWORD}
      />
    </>
  );
}

/** Quita el código usado de la dirección y del historial. */
function clearLink() {
  window.history.replaceState(null, "", window.location.pathname);
}

function MissingLink() {
  return <Done title="El enlace no está completo">Ábralo de nuevo desde el correo o pida uno nuevo.</Done>;
}

function Done({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div role="status" className="flex flex-col gap-4">
      <h2 className="text-title">{title}</h2>
      <p className="leading-relaxed text-muted-foreground">{children}</p>
      <Link href="/acceso" className={buttonVariants({ size: "lg", className: "mt-2 w-full" })}>
        Ir al ingreso
      </Link>
    </div>
  );
}
