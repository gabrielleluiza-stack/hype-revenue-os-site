import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/feedback/module-placeholder";

export const metadata: Metadata = { title: "Performance" };

export default function PerformancePage() {
  return <ModulePlaceholder slug="performance" />;
}
