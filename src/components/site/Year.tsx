import { cacheLife } from "next/cache";

/** Año actual para el pie de página; se prerenderiza y se refresca cada día. */
export async function Year() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
