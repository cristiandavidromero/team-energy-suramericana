"use client";

import { useDeferredValue, useId, useState } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import { EmptyState } from "@/components/admin/page-parts";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DeleteRecord } from "./delete-record";
import { fileKindLabel, type FileKind } from "@/lib/portal/file-kinds";

export type RecordItem = {
  id: string;
  name: string;
  href: string;
  description: string;
  /** Fecha del registro (la visita, el trámite, la foto…), ya escrita. */
  date?: string;
  /** Tipo de la última versión revisada; vacío si todavía no tiene archivo. */
  kind?: FileKind;
  fileName?: string;
  size?: string;
  uploadedAt?: string;
  versions: number;
};

/** Sin tildes ni mayúsculas: «plano» encuentra «Plano». */
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();

type RecordListProps = {
  projectId: string;
  items: RecordItem[];
  /** Encabezado de la columna del nombre, como «Documento» o «Garantía». */
  name: string;
  /** Título de la tabla, como «Documentos». */
  caption: string;
  /** Encabezado de la columna de la fecha, si el tipo tiene fecha. */
  dateLabel?: string;
};

/** Lo que se cargó en una pestaña del proyecto, con filtros por tipo de archivo y por nombre. */
export function RecordList({ projectId, items, name, caption, dateLabel }: RecordListProps) {
  const id = useId();
  const [kind, setKind] = useState<FileKind | "todos" | "sin_archivo">("todos");
  const [query, setQuery] = useState("");
  const search = normalize(useDeferredValue(query));
  const kinds = [...new Set(items.flatMap((item) => (item.kind ? [item.kind] : [])))];
  const withoutFile = items.some((item) => !item.kind);

  const visible = items.filter(
    (item) =>
      (kind === "todos" || (kind === "sin_archivo" ? !item.kind : item.kind === kind)) &&
      (!search || normalize(`${item.name} ${item.fileName ?? ""} ${item.description}`).includes(search)),
  );

  if (items.length === 0) return <EmptyState>Todavía no hay nada aquí. Use «Agregar» para crear el primero.</EmptyState>;
  const columns = dateLabel ? 7 : 6;

  return (
    <>
      <div className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-[14rem_1fr]">
        <Field>
          <FieldLabel htmlFor={`${id}-tipo`}>Tipo de archivo</FieldLabel>
          <select
            id={`${id}-tipo`}
            value={kind}
            onChange={(event) => setKind(event.target.value as typeof kind)}
            className="h-11 w-full rounded-md border border-input bg-card px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
          >
            <option value="todos">Todos ({items.length})</option>
            {kinds.map((value) => (
              <option key={value} value={value}>
                {fileKindLabel[value]} ({items.filter((item) => item.kind === value).length})
              </option>
            ))}
            {withoutFile && <option value="sin_archivo">Sin archivo</option>}
          </select>
        </Field>
        <Field>
          <FieldLabel htmlFor={`${id}-buscar`}>Buscar por nombre</FieldLabel>
          <div className="relative">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={`${id}-buscar`}
              type="search"
              value={query}
              autoComplete="off"
              placeholder="Nombre o nombre del archivo"
              onChange={(event) => setQuery(event.target.value)}
              className="pl-9"
            />
          </div>
        </Field>
      </div>
      <p role="status" className="mt-4 text-sm text-muted-foreground">
        {visible.length === items.length ? `${items.length} en total` : `${visible.length} de ${items.length}`}
      </p>
      <Table caption={caption} className="[&_td]:align-top">
        <TableHeader>
          <TableRow>
            <TableHead>{name}</TableHead>
            {dateLabel && <TableHead>{dateLabel}</TableHead>}
            <TableHead>Tipo</TableHead>
            <TableHead className="text-right">Tamaño</TableHead>
            <TableHead>Subido</TableHead>
            <TableHead className="text-right">Versiones</TableHead>
            <TableHead className="w-28">
              <span className="sr-only">Acciones</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="min-w-56">
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center font-medium break-words underline-offset-4 hover:text-sun-300 hover:underline"
                >
                  {item.name}
                </Link>
                {item.description && <p className="line-clamp-2 text-muted-foreground">{item.description}</p>}
              </TableCell>
              {dateLabel && <TableCell className="whitespace-nowrap">{item.date || "—"}</TableCell>}
              <TableCell>
                {item.kind ? (
                  <span className="inline-flex rounded-sm border border-white/12 bg-white/[0.04] px-2 py-0.5 text-xs">
                    {fileKindLabel[item.kind]}
                  </span>
                ) : (
                  <span className="text-sun-300">Sin archivo</span>
                )}
              </TableCell>
              <TableCell className="text-right font-mono whitespace-nowrap">{item.size ?? "—"}</TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{item.uploadedAt ?? "—"}</TableCell>
              <TableCell className="text-right font-mono">{item.versions}</TableCell>
              <TableCell className="text-right">
                <DeleteRecord projectId={projectId} recordId={item.id} name={item.name} files={item.versions} compact />
              </TableCell>
            </TableRow>
          ))}
          {visible.length === 0 && (
            <tr>
              <td colSpan={columns} className="px-4 py-8 text-center text-muted-foreground">
                Nada coincide con estos filtros.
              </td>
            </tr>
          )}
        </TableBody>
      </Table>
    </>
  );
}
