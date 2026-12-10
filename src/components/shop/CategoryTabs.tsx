import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Pestañas que guardan el filtro en la URL (?categoria=) para que Google indexe
 * cada vista y el enlace se pueda compartir.
 */
export function CategoryTabs({
  label,
  items,
  active,
  variant,
}: {
  label: string;
  items: { href: string; name: string; key: string }[];
  active: string;
  variant: "tech" | "moda";
}) {
  return (
    <nav
      aria-label={label}
      className={cn(
        "flex flex-wrap",
        variant === "tech" ? "gap-1.5 rounded-2xl border border-border bg-card p-1.5" : "gap-2",
      )}
    >
      {items.map((it) => {
        const on = it.key === active;
        return (
          <Link
            key={it.key}
            href={it.href}
            aria-current={on ? "page" : undefined}
            scroll={false}
            className={cn(
              "flex min-h-11 items-center px-[18px] text-[15px] font-semibold",
              variant === "tech" && (on ? "rounded-[11px] bg-sky text-[#04122E]" : "rounded-[11px] text-soft"),
              variant === "moda" &&
                (on
                  ? "rounded-full border-[1.5px] border-primary bg-primary text-primary-foreground"
                  : "rounded-full border-[1.5px] border-input bg-white text-foreground"),
            )}
          >
            {it.name}
          </Link>
        );
      })}
    </nav>
  );
}
