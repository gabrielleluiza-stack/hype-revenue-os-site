import { DemoBanner } from "@/components/layout/demo-banner";
import { config } from "@/core/config/env";

export default function PrivateAreaLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      {config.dataSource === "demo" && <DemoBanner />}
      {children}
    </div>
  );
}
