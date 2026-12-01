import "server-only";

import type { PreviewItem } from "@/components/cms/content-preview";
import { contentDefinitions, type FieldTypeName } from "@/lib/cms/definitions";

import type { Actor } from "./access";
import { getRevisionForPreview } from "./content";
import { getMedia } from "./media";
import { librarySource, toPublicData } from "./site-content";

/** Una revisión, armada igual que en el sitio y también sin sus datos privados. */
export async function getContentPreview<K extends FieldTypeName>(
  actor: Actor,
  type: K,
  entryId: string,
  revisionId: string,
) {
  const { number, data } = await getRevisionForPreview(actor, type, entryId, revisionId);
  const { imagen, video } = contentDefinitions[type].assets(data);
  const assets = await getMedia(actor, [...imagen, ...video]);
  return { number, item: { type, data: toPublicData(type, data, librarySource(assets)) } as PreviewItem };
}
