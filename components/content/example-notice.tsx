import { TriangleAlertIcon } from "lucide-react";

/** Aviso de contenido ficticio. Solo aparece en desarrollo. */
export function ExampleNotice({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="note"
      className="mb-8 flex items-start gap-3 rounded-md bg-sun-500 px-5 py-4 font-semibold text-navy-950"
    >
      <TriangleAlertIcon aria-hidden className="mt-0.5 size-5 shrink-0" />
      {children}
    </p>
  );
}
