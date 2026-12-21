import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { requireOrgContext } from "@/core/tenant/context";
import { EMPLOYMENT_STATUS_LABEL, orgQueries } from "@/domains/org";

import { updatePersonAction } from "../../actions";
import { PersonForm } from "../../_components/person-form";

export const metadata: Metadata = { title: "Pessoa" };

const formatDate = (iso: string | null) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString("pt-BR") : "Não informado");

export default async function PessoaPage({ params, searchParams }: PageProps<"/app/[org]/configuracoes/pessoas/[personId]">) {
  const { org, personId } = await params;
  const { salvo } = await searchParams;
  const { authz } = await requireOrgContext(org);
  // Pessoa de outra organização ou inexistente: 404, sem revelar que existe (ADR-004).
  const found = orgQueries.person(authz, personId);
  if (!found) notFound();
  const { entry, details, canManage } = found;
  const options = canManage ? orgQueries.personFormOptions(authz) : null;
  const base = `/app/${org}/configuracoes/pessoas`;

  return (
    <section aria-labelledby="titulo-pessoa" className="flex flex-col gap-5">
      <Link href={base} className="inline-flex items-center gap-2 text-sm font-semibold">
        <ArrowLeft className="size-4" aria-hidden />
        Pessoas
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="titulo-pessoa" className="text-2xl font-bold">
          {entry.fullName}
        </h2>
        <Badge variant={entry.employmentStatus === "active" ? "accent" : "outline"}>{EMPLOYMENT_STATUS_LABEL[entry.employmentStatus]}</Badge>
        {entry.hasUser && <Badge variant="outline">Acessa o sistema</Badge>}
      </div>
      {salvo === "1" && (
        <p role="status" className="rounded-xl bg-secondary px-4 py-3 text-sm font-medium">
          Pessoa cadastrada.
        </p>
      )}

      <dl className="grid gap-4 rounded-2xl border p-6 sm:grid-cols-2 lg:grid-cols-3">
        <Fact label="Cargo" value={entry.jobTitle ?? "Sem cargo"} />
        <Fact label="Departamento" value={entry.departmentName ?? "Sem departamento"} />
        <Fact
          label="Gestor(a)"
          value={
            entry.managerId ? (
              <Link href={`${base}/${entry.managerId}`} className="underline">
                {entry.managerName}
              </Link>
            ) : (
              "Sem gestor(a)"
            )
          }
        />
        <Fact
          label="Equipes"
          value={entry.teams.length ? entry.teams.map((t) => `${t.name}${t.lead ? " (líder)" : ""}`).join(", ") : "Nenhuma"}
        />
        {details ? (
          <>
            <Fact label="E-mail de trabalho" value={details.workEmail ?? "Não informado"} />
            <Fact label="Início" value={formatDate(details.startedOn)} />
            {details.endedOn && <Fact label="Desligamento" value={formatDate(details.endedOn)} />}
          </>
        ) : (
          <div className="flex items-start gap-2 text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
            E-mail e datas de vínculo ficam visíveis só para quem tem permissão de ver os dados completos desta pessoa.
          </div>
        )}
      </dl>

      {canManage && options && details && (
        <div className="flex flex-col gap-3">
          <h3 className="text-lg font-bold">Editar</h3>
          <PersonForm
            action={updatePersonAction.bind(null, org)}
            options={options}
            submitLabel="Salvar alterações"
            values={{
              person_id: entry.id,
              full_name: entry.fullName,
              work_email: details.workEmail ?? "",
              job_position_id: details.jobPositionId ?? "",
              department_id: entry.departmentId ?? "",
              manager_person_id: entry.managerId ?? "",
              started_on: details.startedOn ?? "",
              employment_status: entry.employmentStatus,
              ended_on: details.endedOn ?? "",
            }}
          />
        </div>
      )}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
