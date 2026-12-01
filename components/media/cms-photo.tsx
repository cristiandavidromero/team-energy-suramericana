import Image from "next/image";

import type { ResolvedPhoto } from "@/lib/cms/fields";

type CmsPhotoProps = {
  /** Puede faltar en la vista previa de un borrador. */
  photo: ResolvedPhoto | null;
  sizes: string;
  className?: string;
  priority?: boolean;
};

/** Foto del CMS que ocupa todo su contenedor, que debe ser `relative`. */
export function CmsPhoto({ photo, sizes, className, priority }: CmsPhotoProps) {
  if (!photo) return null;
  return (
    <Image
      src={photo.src}
      alt={photo.alt}
      fill
      priority={priority}
      {...(photo.blurDataURL ? { placeholder: "blur", blurDataURL: photo.blurDataURL } : {})}
      sizes={sizes}
      className={className}
    />
  );
}
