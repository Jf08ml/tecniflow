"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Package, Settings, ShoppingBag, Users, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
  icon: "box" | "wrench" | "users" | "clipboard" | "settings" | "bag";
  badge?: string;
  /** Texto para lectores de pantalla cuando el badge es solo un número. */
  badgeLabel?: string;
};

const icons = { box: Package, wrench: Wrench, users: Users, clipboard: ClipboardList, settings: Settings, bag: ShoppingBag };

export function AdminNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Panel" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 lg:flex-col lg:overflow-visible">
      {items.map((item) => {
        const Icon = icons[item.icon];
        const active = pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-[15px] whitespace-nowrap",
              active ? "bg-[#1E6BFF] font-semibold text-white" : "font-medium text-[#C4D3F0] hover:bg-[#0A1430]",
            )}
          >
            <Icon aria-hidden="true" className="size-5" />
            {item.label}
            {item.badge && (
              <span className="ml-auto pl-2 font-mono text-[10px] text-[#35E0FF]">
                <span aria-hidden={item.badgeLabel ? true : undefined}>{item.badge}</span>
                {item.badgeLabel && <span className="sr-only">{item.badgeLabel}</span>}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
