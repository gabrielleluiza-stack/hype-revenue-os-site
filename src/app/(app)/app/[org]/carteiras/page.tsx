import type { Metadata } from "next";

import { ModulePlaceholder } from "@/components/feedback/module-placeholder";

export const metadata: Metadata = { title: "Carteiras" };

export default function CarteirasPage() {
  return <ModulePlaceholder slug="carteiras" />;
}
