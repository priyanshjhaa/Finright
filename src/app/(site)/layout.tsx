import { FlowLines } from "@/components/site/FlowLines";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <SiteHeader />
      <main className="relative isolate flex-1">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[600px] overflow-hidden">
          <FlowLines className="absolute top-0 right-0 h-full w-full opacity-40 md:w-[75%] md:opacity-100" />
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-paper" />
        </div>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
