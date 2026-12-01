import Image from "next/image";

import { img, type MediaImageId } from "@/content/media";
import { cn } from "@/lib/utils";

type ProjectGalleryProps = {
  images: MediaImageId[];
  note?: string;
  className?: string;
};

/** Galería de proyecto: una imagen principal y el resto en cuadrícula. */
export function ProjectGallery({ images, note, className }: ProjectGalleryProps) {
  const [first, ...rest] = images;
  if (!first) return null;

  return (
    <figure className={cn("flex flex-col gap-4", className)}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {[first, ...rest].map((id, i) => {
          const image = img(id);
          const lead = i === 0;
          return (
            <li
              key={id}
              className={cn(
                "relative overflow-hidden rounded-md bg-navy-900",
                lead ? "aspect-[16/9] sm:col-span-2" : "aspect-[4/3]",
                // Si el número de miniaturas es impar, la última ocupa dos columnas
                !lead && rest.length % 2 === 1 && i === rest.length && "sm:col-span-2 sm:aspect-[16/7]",
              )}
            >
              <Image
                src={image.src}
                alt={image.alt}
                fill
                placeholder="blur"
                blurDataURL={image.blurDataURL}
                sizes={lead ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 29vw, (min-width: 640px) 50vw, 100vw"}
                className="object-cover"
              />
            </li>
          );
        })}
      </ul>
      {note && <figcaption className="text-sm text-muted-foreground">{note}</figcaption>}
    </figure>
  );
}
