import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDay } from "@/lib/portal/format-day";
import type { PaymentKind } from "@/lib/portal/kinds";
import { formatPesos, paymentKindLabel } from "@/lib/portal/payments";

export type ListedEntry = {
  id: string;
  kind: PaymentKind;
  amount: number;
  occurredOn: string;
  concept: string;
  reference: string | null;
  reversesId: string | null;
  /** Solo para el equipo. */
  createdBy?: string;
  reversed?: boolean;
};

type EntryListProps = {
  entries: ListedEntry[];
  /** Botones de cada movimiento, para Finanzas. */
  actions?: (entry: ListedEntry) => React.ReactNode;
};

/** Movimientos, del más reciente al más antiguo. Las anulaciones aparecen como movimientos propios. */
export function EntryList({ entries, actions }: EntryListProps) {
  if (entries.length === 0) return <p className="text-muted-foreground">Todavía no hay movimientos.</p>;
  return (
    <Table caption="Movimientos" className="[&_td]:align-top">
      <TableHeader>
        <TableRow>
          <TableHead>Fecha</TableHead>
          <TableHead>Concepto</TableHead>
          <TableHead>Tipo</TableHead>
          <TableHead className="text-right">Valor</TableHead>
          {actions && (
            <TableHead className="text-right">
              <span className="sr-only">Acciones</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {entries.map((entry) => (
          <TableRow key={entry.id}>
            <TableCell className="whitespace-nowrap text-muted-foreground">{formatDay(entry.occurredOn)}</TableCell>
            <TableCell className="min-w-56">
              <p className="font-medium break-words">{entry.concept}</p>
              {(entry.reference || entry.createdBy) && (
                <p className="text-muted-foreground">
                  {entry.reference && <span className="font-mono">Ref. {entry.reference}</span>}
                  {entry.reference && entry.createdBy && ". "}
                  {entry.createdBy && `Registró: ${entry.createdBy}`}
                </p>
              )}
            </TableCell>
            <TableCell className="min-w-36">
              <p className="whitespace-nowrap">{paymentKindLabel[entry.kind]}</p>
              {entry.reversesId && <p className="text-muted-foreground">Anula un movimiento anterior</p>}
              {entry.reversed && <p className="text-sun-300">Anulado</p>}
            </TableCell>
            <TableCell className="text-right font-mono whitespace-nowrap">{formatPesos(entry.amount)}</TableCell>
            {actions && <TableCell className="text-right">{actions(entry)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
