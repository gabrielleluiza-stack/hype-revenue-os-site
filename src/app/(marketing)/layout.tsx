import { MarketingFooter } from "@/components/layout/marketing-footer";
import { MarketingHeader } from "@/components/layout/marketing-header";

export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <MarketingHeader />
      <main id="conteudo" className="flex flex-1 flex-col">
        {children}
      </main>
      <MarketingFooter />
    </>
  );
}
