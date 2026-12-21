import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/feedback/module-placeholder";

export const metadata: Metadata = { title: "Automações" };

export default function AutomacoesPage() {
  return <ModulePlaceholder slug="automacoes" />;
}
