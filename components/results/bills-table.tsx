import { billDays, formatCop, formatKwh, formatPeriod, type Result } from "@/lib/results";

/** Cifras de cada factura, para verificar los promedios. */
export function BillsTable({ result }: { result: Pick<Result, "titulo" | "comparaciones"> }) {
  return (
    <>
    <p className="mb-3 text-sm text-muted-foreground md:hidden">Deslice la tabla hacia la izquierda para ver las cifras.</p>
    <div
      role="region"
      aria-label={`Facturas comparadas de ${result.titulo}; desplácese hacia los lados si no ve la tabla completa`}
      tabIndex={0}
      className="overflow-x-auto rounded-md border border-border"
    >
      <table className="w-full min-w-[42rem] border-collapse text-left">
        <caption className="sr-only">Facturas comparadas de {result.titulo}</caption>
        <thead className="bg-card">
          <tr>
            <th scope="col" className="px-4 py-3.5 font-semibold">Momento</th>
            <th scope="col" className="px-4 py-3.5 font-semibold">Período de la factura</th>
            <th scope="col" className="px-4 py-3.5 text-right font-semibold">Días</th>
            <th scope="col" className="px-4 py-3.5 text-right font-semibold">Energía de la red</th>
            <th scope="col" className="px-4 py-3.5 text-right font-semibold">Valor</th>
          </tr>
        </thead>
        {result.comparaciones.map((pair) => (
          <tbody key={pair.antes.desde} className="border-t border-border">
            {([["Antes", pair.antes], ["Después", pair.despues]] as const).map(([label, bill]) => (
              <tr key={label}>
                <th scope="row" className="px-4 py-2.5 font-medium">{label}</th>
                <td className="px-4 py-2.5 text-muted-foreground">{formatPeriod(bill)}</td>
                <td className="px-4 py-2.5 text-right font-mono">{billDays(bill)}</td>
                <td className="px-4 py-2.5 text-right font-mono whitespace-nowrap">{formatKwh(bill.kwh)}</td>
                <td className="px-4 py-2.5 text-right font-mono whitespace-nowrap">{formatCop(bill.valor)}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
    </>
  );
}
