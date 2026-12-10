import { TechHeader } from "@/components/tech/TechHeader";
import { StickyActionBar, TechFooter } from "@/components/tech/TechFooter";

export default function TechLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="tech" className="min-h-svh overflow-x-clip bg-background text-foreground">
      <TechHeader />
      {children}
      <TechFooter />
      <StickyActionBar />
    </div>
  );
}
