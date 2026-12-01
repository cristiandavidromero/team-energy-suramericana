import "server-only";

import type { Actor } from "./access";
import { getDb } from "./db";
import { authorizeClient, buildClientView, listVisibleProjects } from "./private-projects";

// Lo que puede consultar un cliente. Solo lectura.

export async function listClientProjects(actor: Actor) {
  return getDb().transaction((tx) => listVisibleProjects(tx, actor));
}

export async function getClientProject(actor: Actor, projectId: string) {
  return getDb().transaction(async (tx) => buildClientView(tx, await authorizeClient(tx, actor, projectId)));
}
