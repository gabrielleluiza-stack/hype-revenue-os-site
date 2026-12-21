"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Tela 5: quem está na reunião vê o bloco atual e as decisões sem recarregar.
 * No modo demonstração, a página é atualizada a cada 2 segundos; no Supabase, Realtime (caso aprovado no ADR-002).
 * Não atualiza com a aba escondida nem enquanto alguém digita num campo.
 */
export function LiveRefresh({ intervalMs = 2000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const el = document.activeElement;
      if (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
      router.refresh();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
