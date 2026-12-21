/** Estado devolvido por uma Server Action de formulário. */
export type ActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  /** Muda a cada envio, para o formulário saber que pode limpar os campos. */
  at?: number;
};

export const IDLE: ActionState = { status: "idle" };
