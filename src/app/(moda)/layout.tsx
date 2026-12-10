import { ModaFooter, ModaHeader } from "@/components/moda/ModaHeader";

export default function ModaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="moda" className="min-h-svh overflow-x-clip bg-background text-foreground">
      <ModaHeader />
      {children}
      <ModaFooter />
    </div>
  );
}
