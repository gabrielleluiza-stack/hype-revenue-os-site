import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PERMISSIONS, can, type PermissionKey } from "@/core/authorization";
import { requireOrgContext } from "@/core/tenant/context";
import { orgQueries } from "@/domains/org";

import { assignRoleAction } from "../actions";
import { RoleForm } from "../_components/role-form";

export const metadata: Metadata = { title: "Papéis e permissões" };

const SCOPE_LABEL: Record<string, string> = {
  own: "Próprio",
  team: "Equipe",
  department: "Departamento",
  reports: "Linha de gestão",
  org: "Organização",
};
const GROUP_LABEL: Record<string, string> = {
  admin: "Administração",
  org: "Estrutura",
  people: "Pessoas",
  execution: "Execução",
  metrics: "Métricas e painéis",
};

export default async function PapeisPage({ params }: PageProps<"/app/[org]/configuracoes/papeis">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const roles = orgQueries.roles(authz);
  const members = orgQueries.members(authz);
  const manage = can(authz, "admin.roles.manage");
  const keys = Object.keys(PERMISSIONS) as PermissionKey[];
  const groups = [...new Set(keys.map((k) => k.split(".")[0]))];

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="titulo-membros" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-membros" className="text-xl font-bold">
            Quem acessa ({members.length})
          </h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Cargo não dá permissão: o que cada pessoa pode fazer vem do papel. Consultor externo tem acesso com data de
            validade e nunca recebe administração nem dados de pessoas.
          </p>
        </div>
        <ul className="divide-y rounded-2xl border">
          {members.map((m) => (
            <li key={m.userId} className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-col">
                <span className="font-semibold">
                  {m.fullName}
                  {m.isMe && <span className="font-normal text-muted-foreground"> (você)</span>}
                </span>
                {m.email && <span className="text-sm text-muted-foreground">{m.email}</span>}
                <span className="mt-1 flex flex-wrap gap-2">
                  {m.memberType === "external_consultant" && <Badge variant="outline">Consultor externo</Badge>}
                  {m.expiresAt && (
                    <Badge variant="outline">Acesso até {new Date(m.expiresAt).toLocaleDateString("pt-BR")}</Badge>
                  )}
                  {m.status !== "active" && <Badge variant="secondary">{m.status === "expired" ? "Expirado" : "Suspenso"}</Badge>}
                </span>
              </div>
              {manage ? (
                <RoleForm
                  action={assignRoleAction.bind(null, org)}
                  userId={m.userId}
                  memberName={m.fullName}
                  currentRoleId={m.roleIds[0] ?? ""}
                  roles={roles.map((r) => ({ id: r.id, name: r.name }))}
                />
              ) : (
                <span className="text-sm font-medium">{roles.filter((r) => m.roleIds.includes(r.id)).map((r) => r.name).join(", ")}</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="titulo-matriz" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="titulo-matriz" className="text-xl font-bold">
            O que cada papel pode fazer
          </h2>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Cada célula mostra até onde o papel alcança. Sem célula, sem permissão. Os papéis vêm da matriz aprovada e
            cada organização recebe uma cópia.
          </p>
        </div>
        <div role="note" className="flex max-w-3xl gap-3 rounded-2xl border border-border-strong p-4 text-sm">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <p>
            Em produção, as permissões de Administração exigem verificação em duas etapas (MFA). No modo demonstração não
            há login nem MFA, então elas aparecem liberadas para o perfil de administração.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">Permissões por papel</caption>
            <thead>
              <tr className="border-b bg-secondary text-left">
                <th scope="col" className="p-3 font-semibold">
                  Permissão
                </th>
                {roles.map((r) => (
                  <th key={r.id} scope="col" className="p-3 font-semibold">
                    {r.name}
                  </th>
                ))}
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g}>
                <tr className="border-b">
                  <th colSpan={roles.length + 1} scope="colgroup" className="bg-card p-3 pt-5 text-left font-display text-base font-bold">
                    {GROUP_LABEL[g] ?? g}
                  </th>
                </tr>
                {keys
                  .filter((k) => k.startsWith(`${g}.`))
                  .map((k) => (
                    <tr key={k} className="border-b last:border-0">
                      <th scope="row" className="p-3 text-left font-normal">
                        <span className="block">{PERMISSIONS[k].description}</span>
                        <code className="text-xs text-muted-foreground">{k}</code>
                      </th>
                      {roles.map((r) => (
                        <td key={r.id} className="p-3">
                          {r.permissions[k] ? <Badge variant="outline">{SCOPE_LABEL[r.permissions[k]]}</Badge> : <span className="text-muted-foreground" aria-label="sem permissão">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            ))}
          </table>
        </div>
      </section>
    </div>
  );
}
