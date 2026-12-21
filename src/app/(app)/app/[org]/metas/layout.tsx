import { ModuleHeader } from "@/components/layout/module-header";
import { findModule } from "@/components/layout/modules";
import { SectionTabs } from "@/components/layout/section-tabs";

export default async function MetasLayout({ children, params }: LayoutProps<"/app/[org]/metas">) {
  const { org } = await params;
  const tabs = [
    { href: "", label: "Catálogo de métricas" },
    { href: "objetivos", label: "Objetivos" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader module={findModule("metas")} />
      <SectionTabs base={`/app/${org}/metas`} tabs={tabs} label="Seções de Metas" />
      {children}
    </div>
  );
}
