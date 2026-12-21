import { ModuleHeader } from "@/components/layout/module-header";
import { findModule } from "@/components/layout/modules";
import { can } from "@/core/authorization";
import { requireOrgContext } from "@/core/tenant/context";

import { SectionTabs } from "@/components/layout/section-tabs";

export default async function ConfiguracoesLayout({ children, params }: LayoutProps<"/app/[org]/configuracoes">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const tabs = [
    { href: "", label: "Organização" },
    { href: "pessoas", label: "Pessoas" },
    { href: "estrutura", label: "Departamentos e equipes" },
    { href: "papeis", label: "Papéis e permissões" },
    ...(can(authz, "admin.audit.read") ? [{ href: "registro", label: "Registro de alterações" }] : []),
    { href: "dados-demo", label: "Dados de demonstração" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <ModuleHeader module={findModule("configuracoes")} />
      <SectionTabs base={`/app/${org}/configuracoes`} tabs={tabs} />
      {children}
    </div>
  );
}
