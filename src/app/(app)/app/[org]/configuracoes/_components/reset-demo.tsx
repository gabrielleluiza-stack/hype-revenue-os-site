"use client";

import { useTransition } from "react";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function ResetDemoButton({ action }: { action: () => Promise<void> }) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="self-start">
          <RotateCcw aria-hidden />
          Reiniciar dados de demonstração
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Reiniciar os dados?</DialogTitle>
        <DialogDescription>
          Tudo o que foi criado ou alterado nesta máquina volta ao estado inicial, nas duas organizações. Não dá para
          desfazer.
        </DialogDescription>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button variant="destructive" disabled={pending} onClick={() => startTransition(() => action())}>
            {pending ? "Reiniciando..." : "Reiniciar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
