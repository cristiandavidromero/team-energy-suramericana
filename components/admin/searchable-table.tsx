"use client";

import { useDeferredValue, useId, useState } from "react";
import { SearchIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Table, TableBody } from "@/components/ui/table";

type SearchableTableProps = {
  caption: string;
  /** Texto del campo, por ejemplo «Buscar por nombre o correo». */
  searchLabel: string;
  /** Encabezado de la tabla (`TableHeader`). */
  head: React.ReactNode;
  /** Cada fila con el texto en el que se busca. */
  rows: { id: string; text: string; row: React.ReactNode }[];
  /** Columnas, para el mensaje cuando nada coincide. */
  columns: number;
};

/** Sin tildes ni mayúsculas: «jose» encuentra «José». */
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

/** Tabla con un buscador encima. Filtra en el navegador, sin recargar la página. */
export function SearchableTable({ caption, searchLabel, head, rows, columns }: SearchableTableProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const deferred = normalize(useDeferredValue(query));
  const visible = deferred ? rows.filter((item) => normalize(item.text).includes(deferred)) : rows;

  return (
    <>
      <div className="mt-5 max-w-sm">
        <label htmlFor={id} className="sr-only">
          {searchLabel}
        </label>
        <div className="relative">
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={id}
            type="search"
            value={query}
            placeholder={searchLabel}
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            className="pl-9"
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {visible.length === 1 ? "1 resultado" : `${visible.length} resultados`}
      </p>
      <Table caption={caption}>
        {head}
        <TableBody>
          {visible.map((item) => item.row)}
          {visible.length === 0 && (
            <tr>
              <td colSpan={columns} className="px-4 py-8 text-center text-muted-foreground">
                Nadie coincide con «{query.trim()}».
              </td>
            </tr>
          )}
        </TableBody>
      </Table>
    </>
  );
}
