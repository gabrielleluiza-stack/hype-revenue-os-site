import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/feedback/module-placeholder";

export const metadata: Metadata = { title: "Agentes de IA" };

export default function AgentesPage() {
  return <ModulePlaceholder slug="agentes" />;
}
