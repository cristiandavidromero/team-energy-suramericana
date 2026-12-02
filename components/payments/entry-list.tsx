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
    <ul className="divide-y divide-border border-y border-border">
      {entries.map((entry) => (
        <li key={entry.id} className="grid gap-x-8 gap-y-2 py-5 sm:grid-cols-[9rem_1fr_auto] sm:items-baseline">
          <p className="text-sm text-muted-foreground">{formatDay(entry.occurredOn)}</p>
          <div className="min-w-0">
            <p className="font-medium break-words">{entry.concept}</p>
            <p className="text-sm text-muted-foreground">
              {paymentKindLabel[entry.kind]}
              {entry.reference && <span className="font-mono">. Ref. {entry.reference}</span>}
              {entry.reversesId && ". Anula un movimiento anterior"}
              {entry.reversed && ". Anulado"}
              {entry.createdBy && `. Registró: ${entry.createdBy}`}
            </p>
            {actions?.(entry)}
          </div>
          <p className="font-mono sm:text-right">{formatPesos(entry.amount)}</p>
        </li>
      ))}
    </ul>
  );
}
