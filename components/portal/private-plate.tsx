import { Rivets } from "@/components/primitives/rivets";
import { formatPower } from "@/lib/projects";
import { optionLabel } from "@/lib/portal/option-label";
import { projectInfoFields, type ProjectInfo } from "@/lib/portal/record-types";
import { cn } from "@/lib/utils";

const statusDot: Record<string, string> = {
  por_iniciar: "bg-white/60",
  en_ejecucion: "bg-sun-500 shadow-[0_0_10px_var(--color-sun-500)]",
  suspendido: "bg-destructive",
  entregado: "bg-[#3ccf7a] shadow-[0_0_10px_#3ccf7a]",
};

type PrivatePlateProps = { name: string; info: ProjectInfo; headingLevel?: "h1" | "h2" };

/** Placa de características de un proyecto privado. Su título es el de la página. */
export function PrivatePlate({ name, info, headingLevel: Heading = "h1" }: PrivatePlateProps) {
  const power =
    info.potencia !== null && info.unidad ? formatPower({ power: info.potencia, powerUnit: info.unidad }) : undefined;
  const row = "grid grid-cols-[6.5rem_1fr] items-baseline gap-3 border-t border-white/10 pt-4";

  return (
    <div className="panel-dark relative flex flex-col rounded-md border border-white/15 bg-navy-950 p-6 text-white before:pointer-events-none before:absolute before:inset-1.5 before:rounded-[3px] before:border before:border-white/[0.06] sm:p-9">
      <Rivets />
      <Heading className="text-headline break-words">{name}</Heading>
      {power && (
        <p className="mt-8 flex items-baseline gap-2">
          <span
            data-numeric
            className="font-heading text-[clamp(2.75rem,2rem+2.5vw,4rem)] leading-none font-extrabold tracking-[-0.03em] text-sun-500 [font-stretch:115%]"
          >
            {power.value}
          </span>
          <span className="font-mono text-lg text-white/70">{power.unit}</span>
        </p>
      )}
      <dl className="mt-auto grid gap-4 pt-8 text-sm">
        {info.estado && (
          <div className={row}>
            <dt className="text-white/65">Estado</dt>
            <dd className="flex items-center gap-2 font-medium">
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", statusDot[info.estado])} />
              {optionLabel(projectInfoFields.estado, info.estado)}
            </dd>
          </div>
        )}
        {info.ubicacion && (
          <div className={row}>
            <dt className="text-white/65">Ubicación</dt>
            <dd className="break-words">{info.ubicacion}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}
