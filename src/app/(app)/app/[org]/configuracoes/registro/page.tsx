import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { requireOrgContext } from "@/core/tenant/context";
import { orgQueries } from "@/domains/org";

export const metadata: Metadata = { title: "Registro de alterações" };

const ACTION: Record<string, string> = { insert: "Criou", update: "Alterou", delete: "Excluiu" };
const TABLE: Record<string, string> = {
  org_people: "pessoa",
  departments: "departamento",
  teams: "equipe",
  team_memberships: "vínculo de equipe",
  member_roles: "papel de membro",
};

export default async function RegistroPage({ params }: PageProps<"/app/[org]/configuracoes/registro">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const entries = orgQueries.audit(authz);
  // Sem admin.audit.read, a página não existe para este papel (404).
  if (!entries) notFound();

  return (
    <section aria-labelledby="titulo-registro" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="titulo-registro" className="text-xl font-bold">
          Registro de alterações
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Toda mudança feita pelas telas grava quem mudou, quando e o que mudou. As 50 mais recentes aparecem aqui.
        </p>
      </div>
      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
          Nenhuma alteração desde o último reinício dos dados de demonstração.
        </p>
      ) : (
        <ol className="divide-y rounded-2xl border">
          {entries.map((e) => (
            <li key={e.id} className="flex flex-col gap-1 p-4">
              <span className="text-sm text-muted-foreground">{new Date(e.occurred_at).toLocaleString("pt-BR")}</span>
              <span>
                <strong>{e.actorName}</strong> {(ACTION[e.action] ?? e.action).toLowerCase()} {TABLE[e.table_name ?? ""] ?? e.table_name}
              </span>
              {e.changed_columns && e.changed_columns.length > 0 && (
                <span className="text-sm text-muted-foreground">Campos: {e.changed_columns.join(", ")}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
