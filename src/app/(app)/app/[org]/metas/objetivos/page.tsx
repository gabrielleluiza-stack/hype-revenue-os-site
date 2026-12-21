import type { Metadata } from "next";
import Link from "next/link";
import { Flag, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireOrgContext } from "@/core/tenant/context";
import type { AuthzContext } from "@/core/authorization";
import { GOAL_TYPE_LABEL, executionQueries, type GoalNode } from "@/domains/execution";
import { metricsQueries } from "@/domains/metrics";

import { GoalProgressLine, GoalStatusBadge } from "./_components/goal-status";

export const metadata: Metadata = { title: "Objetivos" };

const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

function GoalItem({ node, base, ctx, depth }: { node: GoalNode; base: string; ctx: AuthzContext; depth: number }) {
  const progress = node.metricId && node.status === "active" ? metricsQueries.goalProgress(ctx, { metricId: node.metricId, subject: node.subject, endsOn: node.endsOn }) : null;
  return (
    <li className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-2xl border p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Link href={`${base}/${node.id}`} className="font-bold hover:underline">
            {node.title}
          </Link>
          <GoalStatusBadge status={node.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {GOAL_TYPE_LABEL[node.goalType]} · {node.unitLabel} · {node.ownerName} · até {day(node.endsOn)}
          {node.priorities > 0 ? ` · ${node.priorities} prioridade(s) ligada(s)` : ""}
        </p>
        {progress ? <GoalProgressLine progress={progress} compact /> : node.successCriteria && <p className="text-sm">Critério: {node.successCriteria}</p>}
      </div>
      {node.children.length > 0 && (
        <ul aria-label={`Desdobramentos de ${node.title}`} className={depth < 4 ? "flex flex-col gap-3 border-l-2 pl-4 sm:pl-6" : "flex flex-col gap-3"}>
          {node.children.map((c) => (
            <GoalItem key={c.id} node={c} base={base} ctx={ctx} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Tela 8, Objetivos (HU-EXE-13): árvore com status derivado e vínculos a métricas e prioridades. */
export default async function ObjetivosPage({ params }: PageProps<"/app/[org]/metas/objetivos">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const tree = executionQueries.goalsTree(authz);
  const base = `/app/${org}/metas/objetivos`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Objetivos</h2>
          <p className="text-sm text-muted-foreground">Objetivos da empresa desdobrados em objetivos de área. Com métrica, o status vem da meta do período final.</p>
        </div>
        {tree.canCreate && tree.total > 0 && (
          <Button asChild>
            <Link href={`${base}/novo`}>
              <Plus aria-hidden />
              Novo objetivo
            </Link>
          </Button>
        )}
      </div>

      {tree.total === 0 ? (
        <section className="flex flex-col items-start gap-3 rounded-2xl border-2 border-dashed p-6">
          <Flag className="size-6" aria-hidden />
          <h3 className="text-lg font-bold">Nenhum objetivo ainda</h3>
          <p className="text-muted-foreground">Comece por um objetivo da empresa e desdobre em objetivos de departamento e de equipe.</p>
          {tree.canCreate ? (
            <Button asChild>
              <Link href={`${base}/novo`}>Criar o primeiro objetivo</Link>
            </Button>
          ) : (
            <p className="text-sm">Quem administra a organização cria os objetivos da empresa.</p>
          )}
        </section>
      ) : (
        <ul aria-label="Árvore de objetivos" className="flex flex-col gap-4">
          {tree.roots.map((n) => (
            <GoalItem key={n.id} node={n} base={base} ctx={authz} depth={0} />
          ))}
        </ul>
      )}
    </div>
  );
}
