import { Glow } from "@/components/site/Glow";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="relative isolate flex-1 overflow-x-clip">
        <Glow />
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
