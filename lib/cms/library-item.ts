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
  /** Se subió al panel (no es parte del repositorio): se puede eliminar si nada lo usa. */
  uploaded: boolean;
};

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

/** Busca por nombre o descripción, sin distinguir tildes ni mayúsculas. */
export function filterItems(items: LibraryItem[], query: string) {
  const wanted = normalize(query.trim());
  return wanted ? items.filter((item) => normalize(`${item.name} ${item.defaultAlt}`).includes(wanted)) : items;
}

type Asset = Pick<
  typeof mediaAsset.$inferSelect,
  "id" | "kind" | "name" | "url" | "posterUrl" | "defaultAlt" | "storage"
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
    uploaded: asset.storage !== "repositorio",
  };
}
