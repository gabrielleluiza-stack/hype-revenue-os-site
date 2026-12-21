import { ModuleHeader } from "@/components/layout/module-header";
import { findModule } from "@/components/layout/modules";

import { SectionTabs } from "@/components/layout/section-tabs";

export default async function ExecucaoLayout({ children, params }: LayoutProps<"/app/[org]/execucao">) {
  const { org } = await params;
  const tabs = [
    { href: "", label: "Prioridades do ciclo" },
    { href: "painel", label: "Painel semanal" },
    { href: "issues", label: "Issues" },
    { href: "reunioes", label: "Reuniões" },
    { href: "planejamento", label: "Planejamento trimestral" },
    { href: "plano", label: "Plano Estratégico" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader module={findModule("execucao")} />
      <SectionTabs base={`/app/${org}/execucao`} tabs={tabs} label="Seções da Execução" />
      {children}
    </div>
  );
}
