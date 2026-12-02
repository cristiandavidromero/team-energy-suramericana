import "server-only";

import { cache } from "react";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";

import type { Permission } from "@/lib/roles";

import { loadAccess, type Access, type Actor } from "./access";
import { getAuth } from "./auth";
import { getDb, isPlatformConfigured } from "./db";
import { ServiceError } from "./errors";

/** Sesión de la solicitud. No da permisos por sí sola: eso lo decide `authorize`. */
async function readActor(requestHeaders: Headers): Promise<Actor | undefined> {
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session ? { userId: session.user.id, sessionId: session.session.id } : undefined;
}

/** Acceso de quien hace la solicitud. Se consulta una sola vez por solicitud. */
export const getCurrentAccess = cache(async (): Promise<Access | undefined> => {
  // Nunca al preparar la página de antemano: los datos son privados y dependen de la hora.
  await connection();
  const requestHeaders = await headers();
  // Sin configuración, las páginas privadas no existen y el sitio público sigue igual.
  if (!isPlatformConfigured()) notFound();
  const actor = await readActor(requestHeaders);
  return actor && loadAccess(getDb(), actor);
});

/** Para las páginas de /admin. Los servicios vuelven a comprobar el permiso. */
export async function requirePage(permission: Permission = "panel.entrar"): Promise<Access> {
  const access = await getCurrentAccess();
  if (!access) redirect("/acceso");
  if (!access.permissions.has("panel.entrar")) redirect("/acceso/entrar");
  if (!access.strong) redirect("/acceso/activar");
  if (!access.permissions.has(permission)) notFound();
  return access;
}

/** Para las páginas de /mi-team-energy. Los servicios también comprueban de quién son los datos. */
export async function requirePortalPage(): Promise<Access> {
  const access = await getCurrentAccess();
  if (!access) redirect("/acceso");
  if (!access.permissions.has("portal.entrar")) redirect("/acceso/entrar");
  if (!access.portal) redirect("/acceso/activar");
  return access;
}

/** Para las páginas privadas de /referidos. Los servicios también comprueban de quién son los datos. */
export async function requireReferrerPage(): Promise<Access> {
  const access = await getCurrentAccess();
  if (!access) redirect("/acceso");
  if (!access.permissions.has("referidos.entrar")) redirect("/acceso/entrar");
  if (!access.referrals) redirect("/acceso/activar");
  return access;
}

/** Página que le corresponde a cada persona después de ingresar. */
export function homeFor(access: Access): string {
  if (access.permissions.has("panel.entrar")) return access.strong ? "/admin" : "/acceso/activar";
  if (access.permissions.has("portal.entrar")) return access.portal ? "/mi-team-energy" : "/acceso/activar";
  if (access.permissions.has("referidos.entrar")) return access.referrals ? "/referidos/panel" : "/acceso/activar";
  return "/acceso/sin-permiso";
}

/** Para las Server Actions y la API: no redirige, responde con un error. */
export async function requireActor(requestHeaders: Headers): Promise<Actor> {
  if (!isPlatformConfigured()) throw new ServiceError("no_disponible", "La plataforma no está disponible.");
  const actor = await readActor(requestHeaders);
  if (!actor) throw new ServiceError("sin_sesion", "Su sesión terminó. Ingrese de nuevo.");
  return actor;
}
