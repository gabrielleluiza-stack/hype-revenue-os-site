"use client";

import { startTransition, useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

import { IDLE, type ActionState } from "./action-state";

export function Field({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-erro`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Atributos de acessibilidade para um campo com erro. */
export function invalid(state: ActionState, name: string, id: string) {
  const error = state.fieldErrors?.[name];
  return error ? { "aria-invalid": true as const, "aria-describedby": `${id}-erro` } : {};
}

export function SubmitButton({
  children,
  className,
  variant,
  pending: pendingProp = false,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "outline" | "destructive" | "accent";
  /** Envio em andamento vindo de useActionForm (useFormStatus não o enxerga). */
  pending?: boolean;
}) {
  const pending = useFormStatus().pending || pendingProp;
  return (
    <Button type="submit" disabled={pending} className={className} variant={variant}>
      {pending && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

export function FormMessage({ state }: { state: ActionState }) {
  if (state.status === "idle" || !state.message) return null;
  const Icon = state.status === "error" ? CircleAlert : CircleCheck;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 rounded-xl px-4 py-3 text-sm font-medium",
        state.status === "error"
          ? "border border-destructive/30 bg-destructive/10 text-destructive"
          : "border border-status-on-track/30 bg-status-on-track/10 text-status-on-track",
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}

/**
 * useActionState sem o reset automático do React 19: num erro de validação, o que a pessoa
 * digitou continua no formulário. Sem JavaScript, o `action` do formulário segue funcionando.
 */
export function useActionForm(action: (state: ActionState, formData: FormData) => Promise<ActionState>) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter);
    startTransition(() => formAction(data));
  };
  return [state, formAction, pending, onSubmit] as const;
}
