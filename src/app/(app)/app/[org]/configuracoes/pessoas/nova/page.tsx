import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireOrgContext } from "@/core/tenant/context";
import { orgQueries } from "@/domains/org";

import { createPersonAction } from "../../actions";
import { PersonForm } from "../../_components/person-form";

export const metadata: Metadata = { title: "Nova pessoa" };

export default async function NovaPessoaPage({ params }: PageProps<"/app/[org]/configuracoes/pessoas/nova">) {
  const { org } = await params;
  const { authz } = await requireOrgContext(org);
  const options = orgQueries.personFormOptions(authz);
  // Sem people.person.manage a tela não existe para este papel (404, ADR-004).
  if (!options) notFound();

  return (
    <section aria-labelledby="titulo-nova" className="flex flex-col gap-4">
      <Link href={`/app/${org}/configuracoes/pessoas`} className="inline-flex items-center gap-2 text-sm font-semibold">
        <ArrowLeft className="size-4" aria-hidden />
        Pessoas
      </Link>
      <h2 id="titulo-nova" className="text-xl font-bold">
        Nova pessoa
      </h2>
      <PersonForm
        action={createPersonAction.bind(null, org)}
        options={options}
        submitLabel="Cadastrar pessoa"
        values={{ full_name: "", work_email: "", job_position_id: "", department_id: "", manager_person_id: "", started_on: "" }}
      />
    </section>
  );
}
