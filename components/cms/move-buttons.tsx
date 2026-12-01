"use client";

import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";

import { moveEntryAction } from "@/app/admin/content-actions";
import { Button } from "@/components/ui/button";
import type { ContentType } from "@/lib/cms/type-names";
import { runAction } from "@/lib/run-action";

type MoveButtonsProps = { type: ContentType; id: string; title: string; first: boolean; last: boolean };

/** Cambia el orden en el sitio, de inmediato. */
export function MoveButtons({ type, id, title, first, last }: MoveButtonsProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  async function move(direction: "subir" | "bajar") {
    // `aria-disabled` conserva el foco en el botón; por eso se comprueba aquí.
    if (pending || (direction === "subir" ? first : last)) return;
    setPending(true);
    setError(undefined);
    const result = await runAction(() => moveEntryAction(type, id, direction));
    if (!result.ok) setError(result.message);
    setPending(false);
  }

  return (
    <div>
      <div className="flex gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Subir ${title}`}
          aria-disabled={first || pending}
          className="aria-disabled:opacity-50"
          onClick={() => move("subir")}
        >
          <ArrowUpIcon aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Bajar ${title}`}
          aria-disabled={last || pending}
          className="aria-disabled:opacity-50"
          onClick={() => move("bajar")}
        >
          <ArrowDownIcon aria-hidden />
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
