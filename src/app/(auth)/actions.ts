"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { config } from "@/core/config/env";
import { safeNext } from "@/core/identity/safe-next";
import { DEMO_SESSION_COOKIE, findDemoProfile } from "@/core/identity/session";

const enterSchema = z.object({
  profileId: z.string().min(1),
  next: z.string().optional(),
});

/** Entra no modo demonstração com um perfil fictício (D-12). Não é autenticação. */
export async function enterDemo(formData: FormData) {
  if (config.dataSource !== "demo") throw new Error("O modo demonstração está desligado (DATA_SOURCE diferente de demo).");
  const input = enterSchema.parse({
    profileId: formData.get("profileId"),
    next: formData.get("next") ?? undefined,
  });
  if (!findDemoProfile(input.profileId)) throw new Error("Perfil de demonstração desconhecido.");

  (await cookies()).set(DEMO_SESSION_COOKIE, input.profileId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  redirect(safeNext(input.next));
}

export async function signOut() {
  (await cookies()).delete(DEMO_SESSION_COOKIE);
  redirect("/entrar");
}
