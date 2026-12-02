"use client";

import { useRef, useState, useTransition } from "react";

import { addPaymentAction, reversePaymentAction, showPaymentsAction } from "@/app/admin/client-actions";
import { FormError, formText, SubmitButton, TextField } from "@/components/access/form-parts";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { paymentKinds, type PaymentKind } from "@/lib/portal/kinds";
import { formatPesos, parsePesos, paymentKindLabel } from "@/lib/portal/payments";
import { runAction } from "@/lib/run-action";

export function NewPaymentEntry({ projectId, today }: { projectId: string; today: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState("");
  const [pending, startTransition] = useTransition();
  const parsed = parsePesos(amount);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(undefined);
    setMessage("");
    if (parsed === undefined) return setError("Escriba el valor en pesos, sin centavos. Por ejemplo: 1.250.000.");
    startTransition(async () => {
      const result = await runAction(() =>
        addPaymentAction(projectId, {
          kind: formText(form, "tipo") as PaymentKind,
          amount: parsed,
          occurredOn: formText(form, "fecha"),
          concept: formText(form, "concepto"),
          reference: formText(form, "referencia"),
        }),
      );
      if (!result.ok) return setError(result.message);
      formRef.current?.reset();
      setAmount("");
      setMessage("Movimiento registrado.");
    });
  }

  return (
    <form ref={formRef} onSubmit={submit} className="mt-6 flex max-w-3xl flex-col gap-6">
      <FormError message={error} />
      <fieldset>
        <legend className="text-sm font-medium">Tipo de movimiento</legend>
        <div className="mt-2 flex flex-wrap gap-x-6">
          {paymentKinds.map((kind, index) => (
            <label key={kind} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="tipo" value={kind} defaultChecked={index === 0} className="size-4 accent-sun-500" />
              {paymentKindLabel[kind]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField
          label="Valor en pesos"
          name="valor"
          inputMode="numeric"
          autoComplete="off"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          help={
            parsed === undefined
              ? "Sin centavos. Solo un ajuste puede ser negativo, por ejemplo -50.000."
              : `Valor: ${formatPesos(parsed)}`
          }
        />
        <TextField label="Fecha" name="fecha" type="date" defaultValue={today} />
        <TextField label="Concepto" name="concepto" autoComplete="off" maxLength={200} help="Como aparece en la contabilidad." />
        <TextField label="Factura o recibo (opcional)" name="referencia" autoComplete="off" maxLength={80} required={false} />
      </div>
      <p className="max-w-2xl text-muted-foreground">
        Registre solo valores confirmados en la contabilidad. Un movimiento no se puede editar ni borrar: si se equivoca,
        anúlelo y registre otro.
      </p>
      <div className="max-w-xs">
        <SubmitButton pending={pending}>Registrar movimiento</SubmitButton>
      </div>
      <p aria-live="polite" className="text-sm">
        {message}
      </p>
    </form>
  );
}

export function ReverseEntry({ projectId, entry }: { projectId: string; entry: { id: string; concept: string } }) {
  return (
    <div className="mt-3">
      <ConfirmButton
        label="Anular"
        subject={entry.concept}
        warning="Se registrará un movimiento por el mismo valor con signo contrario, con la fecha de hoy. El original se conserva."
        action={() => reversePaymentAction(projectId, entry.id)}
      />
    </div>
  );
}

export function ShowPayments({ projectId, visible }: { projectId: string; visible: boolean }) {
  return (
    <ConfirmButton
      key={String(visible)}
      variant={visible ? "outline" : "default"}
      label={visible ? "Ocultar los pagos" : "Mostrar los pagos"}
      subject="pagos del proyecto"
      warning={
        visible
          ? "Nadie de la empresa podrá ver los pagos de este proyecto."
          : "Las personas autorizadas por la empresa verán estos movimientos y el saldo. Revise antes que coincidan con la contabilidad."
      }
      action={() => showPaymentsAction(projectId, !visible)}
    />
  );
}
