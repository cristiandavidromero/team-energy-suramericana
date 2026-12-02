"use client";

import { useState } from "react";
import Image from "next/image";

import { Button } from "@/components/ui/button";

type Photo = { id: string; src: string; description: string; details: string };

/** Fotos que se cargan al principio. Son privadas y no se guardan en el navegador. */
const STEP = 9;

export function PhotoGrid({ photos }: { photos: Photo[] }) {
  const [shown, setShown] = useState(STEP);
  return (
    <>
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {photos.slice(0, shown).map((photo) => (
          <li key={photo.id}>
            <figure>
              <a
                href={photo.src}
                target="_blank"
                aria-label={`Abrir la foto en otra pestaña: ${photo.description}`}
                className="relative block aspect-[4/3] overflow-hidden rounded-md bg-navy-900"
              >
                {/* Sin el optimizador: guardaría copias de fotos privadas. */}
                <Image src={photo.src} alt="" fill unoptimized sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
              </a>
              <figcaption className="mt-3">
                <p>{photo.description}</p>
                <p className="mt-1 text-sm text-muted-foreground">{photo.details}</p>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {photos.length > shown && (
        <div className="mt-10">
          <Button type="button" variant="outline" onClick={() => setShown(shown + STEP)}>
            Ver más fotos
          </Button>
        </div>
      )}
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {photos.length > STEP && `Se muestran ${Math.min(shown, photos.length)} de ${photos.length} fotos.`}
      </p>
    </>
  );
}
