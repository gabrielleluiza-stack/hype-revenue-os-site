"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

import { cn } from "@/lib/utils";

/** RN-EXE-042: tempo decorrido no bloco, com aviso ao estourar. O tempo é indicativo: nada encerra sozinho. */
export function BlockTimer({ startedAt, minutes }: { startedAt: string; minutes: number }) {
  // Começa vazio para o HTML do servidor e o do navegador baterem; o relógio liga no navegador.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);
  if (now === null)
    return (
      <div className="flex items-center gap-2 rounded-full border border-border-strong px-3 py-1 text-sm font-semibold tabular-nums">
        <Timer className="size-4" aria-hidden />
        --:-- de {minutes} min
      </div>
    );
  const elapsed = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const over = elapsed > minutes * 60;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  return (
    <div className={cn("flex items-center gap-2 rounded-full border-2 px-3 py-1 text-sm font-semibold tabular-nums", over ? "border-status-off-track text-status-off-track" : "border-foreground/20")}>
      <Timer className="size-4" aria-hidden />
      <span>
        <span className="sr-only">Tempo no bloco: </span>
        {mm}:{ss} de {minutes} min
      </span>
      {over && <span>· passou do tempo</span>}
    </div>
  );
}
