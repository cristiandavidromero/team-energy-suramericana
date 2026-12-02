import "server-only";

import { projectAssetIds } from "@/lib/cms/project-data";
import { projectIndicators } from "@/lib/projects";

import { authorize, type Actor } from "./access";
import { getRevisionForPreview } from "./content";
import { getDb } from "./db";
import { getMedia } from "./media";
import { buildProject, readPublishedProjects } from "./public-projects";

/** Una revisión del proyecto, armada igual que en el sitio. */
export async function getProjectPreview(actor: Actor, entryId: string, revisionId: string) {
  const { number, data } = await getRevisionForPreview(actor, "proyecto", entryId, revisionId);
  const assets = await getMedia(actor, projectAssetIds(data));
  return {
    number,
    missingPower: data.power === null,
    project: buildProject(data, new Map(assets.map((asset) => [asset.id, asset]))),
  };
}

/** Proyectos visibles que se pueden enlazar desde otro contenido. */
export async function listProjectOptions(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    return (await readPublishedProjects(tx)).map(({ slug, name }) => ({ slug, title: name }));
  });
}

/** Indicadores de los proyectos visibles y los proyectos que suman potencia. */
export async function getProjectReport(actor: Actor) {
  return getDb().transaction(async (tx) => {
    await authorize(tx, actor, "contenido.ver");
    const projects = await readPublishedProjects(tx);
    return {
      indicators: projectIndicators(projects),
      completed: projects.filter((project) => project.status === "culminado"),
    };
  });
}
