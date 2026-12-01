import type { mediaAsset } from "@/db/schema";

/** Archivo de la biblioteca, con lo que necesitan las pantallas. */
export type LibraryItem = {
  id: string;
  kind: "imagen" | "video";
  name: string;
  /** Foto, o portada del video. */
  preview: string;
  defaultAlt: string;
  archived: boolean;
  /** Contenidos que lo usan en alguna revisión. */
  uses: number;
};

type Asset = Pick<
  typeof mediaAsset.$inferSelect,
  "id" | "kind" | "name" | "url" | "posterUrl" | "defaultAlt"
> & { archivedAt: Date | string | null; uses?: number };

export function toLibraryItem(asset: Asset): LibraryItem {
  return {
    id: asset.id,
    kind: asset.kind,
    name: asset.name,
    preview: asset.posterUrl ?? asset.url,
    defaultAlt: asset.defaultAlt,
    archived: asset.archivedAt !== null,
    uses: asset.uses ?? 0,
  };
}
