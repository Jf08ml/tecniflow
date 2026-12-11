import { site } from "@/lib/site";

/** Redes del negocio, para los pies de página. */
export function SocialLinks({ className = "" }: { className?: string }) {
  return (
    <ul aria-label="Redes sociales" className={`flex flex-wrap gap-x-5 gap-y-2 ${className}`}>
      {site.social.map((s) => (
        <li key={s.name}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
            {s.name}
          </a>
        </li>
      ))}
    </ul>
  );
}
