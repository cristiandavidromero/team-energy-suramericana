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
  constructor(
    readonly code: ServiceErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ServiceError";
  }
}

/** Para páginas: `undefined` si el contenido no existe. Los demás errores siguen su curso. */
export function undefinedIfMissing(error: unknown): undefined {
  if (error instanceof ServiceError && error.code === "no_encontrado") return undefined;
  throw error;
}
