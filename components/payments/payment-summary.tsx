import { formatPesos, type Totals } from "@/lib/portal/payments";

/** Valor acordado, ajustes, pagos confirmados y saldo. */
export function PaymentSummary({ totals }: { totals: Totals }) {
  const items = [
    ["Valor acordado", totals.agreed],
    ["Ajustes", totals.adjustments],
    ["Pagos confirmados", totals.paid],
  ] as const;
  const inFavor = totals.balance < 0;
  return (
    <dl className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="bg-card p-6">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-2 font-mono text-xl break-words">{formatPesos(value)}</dd>
        </div>
      ))}
      <div className="bg-navy-950 p-6">
        <dt className="text-sm text-white/70">{inFavor ? "Saldo a favor del cliente" : "Saldo pendiente"}</dt>
        <dd className="mt-2 font-mono text-2xl break-words text-sun-500">{formatPesos(Math.abs(totals.balance))}</dd>
      </div>
    </dl>
  );
}
