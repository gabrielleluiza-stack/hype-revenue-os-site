"use client";

import type { ActionState } from "@/components/forms/action-state";
import { FormMessage, SubmitButton, useActionForm } from "@/components/forms/form-parts";
import { NativeSelect } from "@/components/ui/select";

export function RoleForm({
  action,
  userId,
  memberName,
  currentRoleId,
  roles,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  userId: string;
  memberName: string;
  currentRoleId: string;
  roles: { id: string; name: string }[];
}) {
  const [state, formAction, pending, onSubmit] = useActionForm(action);
  const id = `role-${userId}`;
  return (
    <form action={formAction} onSubmit={onSubmit} className="flex flex-col gap-2">
      <input type="hidden" name="user_id" value={userId} />
      <div className="flex gap-2">
        <label htmlFor={id} className="sr-only">
          Papel de {memberName}
        </label>
        <NativeSelect id={id} name="role_id" defaultValue={currentRoleId} className="h-10 sm:w-56">
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </NativeSelect>
        <SubmitButton pending={pending} variant="outline">Salvar</SubmitButton>
      </div>
      <FormMessage state={state} />
    </form>
  );
}
