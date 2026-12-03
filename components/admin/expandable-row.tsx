"use client";

import { useId, useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { TableCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

type ExpandableRowProps = {
  /** Celdas de la fila, sin la última (la del botón). */
  cells: React.ReactNode;
  /** Total de columnas, contando la del botón. */
  columns: number;
  /** Texto del botón, por ejemplo «Cambiar el acceso». */
  label: string;
  /** Para los lectores de pantalla: de quién o de qué. */
  subject: string;
  children: React.ReactNode;
};

/** Fila de tabla con un botón que abre, debajo, los controles de ese elemento. */
export function ExpandableRow({ cells, columns, label, subject, children }: ExpandableRowProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <TableRow className={cn(open && "bg-white/[0.03]")}>
        {cells}
        <TableCell className="text-right">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((value) => !value)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2 font-medium whitespace-nowrap underline-offset-4 hover:text-sun-300 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {label}
            <span className="sr-only">: {subject}</span>
            <ChevronDownIcon aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
          </button>
        </TableCell>
      </TableRow>
      <tr id={id} hidden={!open} className="bg-white/[0.03]">
        <td colSpan={columns} className="px-4 pt-2 pb-8 sm:px-6">
          {children}
        </td>
      </tr>
    </>
  );
}
