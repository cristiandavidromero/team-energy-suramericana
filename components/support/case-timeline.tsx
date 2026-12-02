import { formatMoment } from "@/lib/format-moment";
import type { CaseEventKind, CasePriority, CaseStatus } from "@/lib/portal/kinds";
import { casePriorityLabel, caseStatusLabel, caseStatusStaffLabel } from "@/lib/portal/support";
import { cn } from "@/lib/utils";

export type TimelineEvent = {
  id: number;
  kind: CaseEventKind;
  body: string | null;
  value: string | null;
  createdAt: Date;
  author: string;
};

/** Historial del caso. El equipo ve también las notas internas y los cambios. */
export function CaseTimeline({ events, staff = false }: { events: TimelineEvent[]; staff?: boolean }) {
  const statuses = staff ? caseStatusStaffLabel : caseStatusLabel;
  const change = (event: TimelineEvent) => {
    const value = event.value ?? "";
    if (event.kind === "estado") return `cambió el estado a «${statuses[value as CaseStatus] ?? value}»`;
    if (event.kind === "prioridad") return `cambió la prioridad a «${casePriorityLabel[value as CasePriority] ?? value}»`;
    return value === "sin_asignar" ? "quitó la asignación" : `asignó el caso a ${value}`;
  };

  return (
    <ol className="flex flex-col gap-4">
      {events.map((event) => {
        const time = <time dateTime={event.createdAt.toISOString()}>{formatMoment(event.createdAt)}</time>;
        if (event.kind !== "mensaje" && event.kind !== "nota_interna") {
          return (
            <li key={event.id} className="text-sm text-muted-foreground">
              {event.author} {change(event)}. {time}
            </li>
          );
        }
        const note = event.kind === "nota_interna";
        return (
          <li
            key={event.id}
            className={cn("rounded-md border p-5", note ? "border-dashed border-sun-500/60 bg-sun-500/5" : "border-border bg-card")}
          >
            <p className="text-sm">
              <span className="font-medium">{event.author}</span>
              {note && <span className="text-sun-300"> (nota interna: el cliente no la ve)</span>}
              <span className="text-muted-foreground">. {time}</span>
            </p>
            <p className="mt-3 leading-relaxed break-words whitespace-pre-line">{event.body}</p>
          </li>
        );
      })}
    </ol>
  );
}
