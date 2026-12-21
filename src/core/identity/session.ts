import "server-only";

import { cookies } from "next/headers";

import type { Assurance } from "@/core/authorization";
import { config } from "@/core/config/env";
import { readDemoDb } from "@/demo/store";

/**
 * Sessão do modo demonstração (D-12): o cookie guarda só o id de um perfil fictício.
 * NÃO é autenticação. Qualquer pessoa com acesso ao navegador escolhe qualquer perfil.
 * Na etapa do Supabase, este módulo ganha o adaptador com Supabase Auth.
 */
export const DEMO_SESSION_COOKIE = "hype_demo_profile";

export type SessionUser = {
  id: string;
  fullName: string;
  email: string;
  kind: "demo";
  /** Sem MFA na demonstração; ver Assurance em core/authorization. */
  assurance: Assurance;
};

export function findDemoProfile(id: string | undefined) {
  return readDemoDb().profiles.find((p) => p.id === id);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  if (config.dataSource !== "demo") return null;
  const id = (await cookies()).get(DEMO_SESSION_COOKIE)?.value;
  const profile = findDemoProfile(id);
  return profile ? { id: profile.id, fullName: profile.full_name, email: profile.email, kind: "demo", assurance: "demo" } : null;
}
