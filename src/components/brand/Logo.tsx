import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Mientras no exista el logo en SVG/PNG transparente, se recorta el ícono del
 * JPG y se integra con mix-blend-mode (screen sobre oscuro, multiply sobre claro).
 * Cuando llegue el SVG, basta con cambiar LogoMark por un <Image src="/brand/icono.svg">.
 */
const sources = {
  dark: { src: "/brand/logo-fondo-negro.jpg", w: 1312, h: 1199, crop: { x: 172, y: 43, w: 968, h: 947 }, blend: "screen" },
  light: { src: "/brand/logo-fondo-blanco.jpg", w: 1179, h: 1114, crop: { x: 272, y: 142, w: 622, h: 570 }, blend: "multiply" },
} as const;

export function LogoMark({
  size = 44,
  tone = "dark",
  alt = "",
  priority = false,
  className,
}: {
  size?: number;
  tone?: keyof typeof sources;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const s = sources[tone];
  const boxW = Math.round((size * s.crop.w) / s.crop.h);
  const scale = boxW / s.crop.w;
  return (
    <span
      className={cn("relative block shrink-0 overflow-hidden", className)}
      style={{ width: boxW, height: size }}
    >
      <Image
        src={s.src}
        alt={alt}
        width={Math.round(s.w * scale)}
        height={Math.round(s.h * scale)}
        priority={priority}
        className="absolute max-w-none"
        style={{ left: -s.crop.x * scale, top: -s.crop.y * scale, mixBlendMode: s.blend }}
      />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display font-extrabold tracking-[-0.5px]", className)}>
      Tecni<span className="text-sky">Flow</span>
    </span>
  );
}

export function Logo({
  variant,
  href = "/",
  size = 44,
}: {
  variant: "tech" | "moda" | "admin";
  href?: string;
  size?: number;
}) {
  const suffix = variant === "tech" ? "TECH" : variant === "moda" ? "WEAR" : "ADMIN";
  return (
    <Link href={href} className="flex items-center gap-2.5 text-foreground" aria-label="TecniFlow, ir a la entrada">
      <LogoMark size={size} tone={variant === "tech" ? "dark" : "light"} />
      <span className="flex flex-col leading-none">
        <Wordmark className="text-[19px] sm:text-[22px]" />
        <span className="mt-1 font-mono text-[9px] tracking-[2px] text-accent sm:text-[10px]">{suffix}</span>
      </span>
    </Link>
  );
}
