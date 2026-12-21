import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Hype Revenue OS",
    template: "%s · Hype Revenue OS",
  },
  description: "Estratégia em execução: prioridades, métricas, reunião semanal e CRM no mesmo sistema.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
