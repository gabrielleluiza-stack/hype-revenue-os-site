import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/feedback/module-placeholder";

export const metadata: Metadata = { title: "CRM" };

export default function CrmPage() {
  return <ModulePlaceholder slug="crm" />;
}
