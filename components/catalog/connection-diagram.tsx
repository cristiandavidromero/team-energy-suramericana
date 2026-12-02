import { Rivets } from "@/components/primitives/rivets";

type ConnectionDiagramProps = {
  product: string;
  inputs: string[];
  outputs: string[];
};

/** Esquema de entradas y salidas del producto. Se arma con los datos de su archivo. */
export function ConnectionDiagram({ product, inputs, outputs }: ConnectionDiagramProps) {
  return (
    <div className="grid items-center lg:grid-cols-[1fr_auto_1fr]">
      <Ports title="Entradas" items={inputs} side="input" />

      <div className="relative mx-auto flex w-full max-w-sm items-center justify-center self-stretch rounded-md border border-white/15 bg-navy-950 px-10 py-12 text-center text-white before:pointer-events-none before:absolute before:inset-1.5 before:rounded-[3px] before:border before:border-white/[0.06] lg:w-72">
        <Rivets />
        <p translate="no" className="text-title">
          {product}
        </p>
      </div>

      <Ports title="Salidas" items={outputs} side="output" />
    </div>
  );
}

function Ports({ title, items, side }: { title: string; items: string[]; side: "input" | "output" }) {
  const input = side === "input";
  const wire = <span aria-hidden className={`hidden h-[3px] min-w-12 flex-1 lg:block ${input ? "bg-sun-500" : "bg-white/60"}`} />;
  const drop = <span aria-hidden className={`mx-auto h-10 w-[3px] lg:hidden ${input ? "bg-sun-500" : "bg-white/60"}`} />;

  return (
    <div className="flex flex-col">
      {!input && drop}
      <div className="mx-auto w-full max-w-sm lg:mx-0 lg:max-w-none">
        <h3 className={`mb-4 text-sm font-semibold text-muted-foreground ${input ? "" : "lg:text-right"}`}>{title}</h3>
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <li key={item} className="flex items-center">
              {!input && wire}
              <span className="w-full rounded-md border border-border bg-card px-5 py-3.5 font-medium lg:w-auto">
                {item}
              </span>
              {input && wire}
            </li>
          ))}
        </ul>
      </div>
      {/* Equilibra el alto del título para que las líneas lleguen al centro de la placa */}
      <span aria-hidden className="hidden h-9 lg:block" />
      {input && drop}
    </div>
  );
}
