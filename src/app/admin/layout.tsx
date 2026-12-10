import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin | TecniFlow" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <div data-theme="admin" className="min-h-svh bg-background text-foreground">
      {children}
    </div>
  );
}
