import { z } from "zod";

// Regla común del navegador y el servidor.

export const MIN_PASSWORD = 12;
export const MAX_PASSWORD = 128;

export const passwordSchema = z
  .string()
  .min(MIN_PASSWORD, `Use al menos ${MIN_PASSWORD} caracteres.`)
  .max(MAX_PASSWORD, `Use máximo ${MAX_PASSWORD} caracteres.`);
