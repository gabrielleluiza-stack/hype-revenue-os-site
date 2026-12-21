import { ModuleHeader } from "@/components/layout/module-header";
import { findModule } from "@/components/layout/modules";

export default function TarefasLayout({ children }: LayoutProps<"/app/[org]/tarefas">) {
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader module={findModule("tarefas")} />
      {children}
    </div>
  );
}
