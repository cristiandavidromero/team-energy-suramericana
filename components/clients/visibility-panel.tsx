"use client";

import { ConfirmButton } from "@/components/admin/confirm-button";
import { focusField } from "@/components/cms/editor-fields";
import type { ActionResult } from "@/lib/server/action";

type VisibilityPanelProps = {
  subject: string;
  visible: boolean;
  /** Qué ve el cliente en este momento. */
  status: string;
  showWarning: string;
  hideWarning: string;
  /** Lo que falta para mostrarlo. `field` lleva al campo. */
  issues: { message: string; field?: string }[];
  /** Hay cambios sin guardar. */
  dirty: boolean;
  action: (visible: boolean) => Promise<ActionResult>;
  /** Otros botones. */
  children?: React.ReactNode;
  canShow?: boolean;
};

/** Qué ve el cliente, qué falta y el botón para mostrarlo u ocultarlo. */
export function VisibilityPanel(props: VisibilityPanelProps) {
  const { subject, visible, status, showWarning, hideWarning, issues, dirty, action, children, canShow = true } = props;
  return (
    <section aria-label="Lo que ve el cliente" className="mt-10 max-w-3xl">
      <p aria-live="polite" className="border-l-2 border-sun-500 pl-4 text-lead">
        {status}
      </p>
      {!visible && canShow && issues.length > 0 && (
        <div className="mt-6">
          <p className="font-medium">Falta para mostrarlo:</p>
          <ul className="mt-2 list-disc pl-5">
            {issues.map(({ message, field }) => (
              <li key={message} className="py-1">
                {field ? (
                  <a
                    href={`#${field}`}
                    className="underline underline-offset-4 hover:text-sun-300"
                    onClick={(event) => {
                      // Lleva también el foco, no solo la vista.
                      event.preventDefault();
                      focusField(field);
                    }}
                  >
                    {message}
                  </a>
                ) : (
                  message
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {dirty && <p className="mt-5">Guarde sus cambios antes de mostrarlo u ocultarlo.</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        {(visible || canShow) && (
          <ConfirmButton
            key={String(visible)}
            variant={visible ? "outline" : "default"}
            label={visible ? "Ocultar al cliente" : "Mostrar al cliente"}
            subject={subject}
            disabled={dirty || (!visible && issues.length > 0)}
            warning={visible ? hideWarning : showWarning}
            action={() => action(!visible)}
          />
        )}
        {children}
      </div>
    </section>
  );
}
