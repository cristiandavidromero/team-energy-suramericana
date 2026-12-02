// Solicitudes del navegador a /api/auth.

type AuthResult<T> = { ok: true; data: T } | { ok: false; message: string };

const messages: Partial<Record<string, string>> = {
  INVALID_EMAIL_OR_PASSWORD: "El correo o la contraseña no son correctos.",
  INVALID_PASSWORD: "La contraseña no es correcta.",
  INVALID_CODE: "El código no es correcto o ya venció.",
  INVALID_BACKUP_CODE: "El código de recuperación no es correcto o ya se usó.",
  INVALID_TWO_FACTOR_COOKIE: "El ingreso venció. Escriba de nuevo su correo y contraseña.",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "Demasiados intentos. Escriba de nuevo su correo y contraseña.",
  ACCOUNT_LIMITED: "Demasiados intentos con este correo. Espere 15 minutos.",
  INVALID_TOKEN: "El enlace venció o ya se usó. Pida uno nuevo.",
  PASSWORD_TOO_SHORT: "La contraseña es muy corta.",
  PASSWORD_TOO_LONG: "La contraseña es muy larga.",
};

export async function authPost<T = unknown>(route: string, body: unknown = {}): Promise<AuthResult<T>> {
  try {
    const response = await fetch(`/api/auth${route}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data: unknown = await response.json().catch(() => null);
    if (response.ok) return { ok: true, data: data as T };

    const code = typeof data === "object" && data !== null && "code" in data ? String(data.code) : "";
    return {
      ok: false,
      message:
        messages[code] ??
        (response.status === 429
          ? "Demasiados intentos. Espere unos minutos."
          : "No pudimos completar la solicitud. Intente de nuevo."),
    };
  } catch {
    return { ok: false, message: "No hay conexión. Revise su internet e intente de nuevo." };
  }
}
