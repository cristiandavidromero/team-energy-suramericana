/** Error esperado, con un mensaje que se puede mostrar a la persona. */
export type ServiceErrorCode =
  | "sin_sesion"
  | "sin_permiso"
  | "confirmar_identidad"
  | "datos_invalidos"
  | "no_encontrado"
  | "conflicto"
  | "demasiados_intentos"
  | "no_disponible";

export class ServiceError extends Error {
  /** La cuenta a la que un control de permiso le negó el acceso. Cuenta para las alertas. */
  readonly deniedUserId?: string;

  constructor(
    readonly code: ServiceErrorCode,
    message: string,
    options: { deniedUserId?: string } = {},
  ) {
    super(message);
    this.name = "ServiceError";
    this.deniedUserId = options.deniedUserId;
  }
}

/** Para páginas: `undefined` si el contenido no existe. Los demás errores siguen su curso. */
export async function undefinedIfMissing(error: unknown): Promise<undefined> {
  if (error instanceof ServiceError && error.code === "no_encontrado") {
    // Un cliente que prueba direcciones de proyectos ajenos llega aquí.
    if (error.deniedUserId) await (await import("./alerts")).noteDenied(error);
    return undefined;
  }
  throw error;
}
