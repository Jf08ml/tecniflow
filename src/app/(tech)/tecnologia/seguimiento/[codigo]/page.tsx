import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { RepairTracker } from "@/components/tech/RepairTracker";
import { TrackForm } from "@/components/tech/TrackForm";
import { getPublicOrder } from "@/db/repair-queries";
import { deviceLabels, normalizeOrderCode, statusLabels, statusStep } from "@/lib/repairs";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Estado de tu reparación",
  // Cada código es de un cliente: no debe aparecer en buscadores.
  robots: { index: false, follow: false },
};

const dateFmt = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: site.timeZone });

export default function OrderStatusPage({ params }: PageProps<"/tecnologia/seguimiento/[codigo]">) {
  return (
    <main className="mx-auto flex max-w-[640px] flex-col gap-6 px-5 py-12 sm:px-6 sm:py-20">
      <span className="font-mono text-[13px] text-accent">Seguimiento</span>
      <Suspense fallback={<OrderSkeleton />}>
        {params.then(({ codigo }) => (
          <OrderStatus codigo={codigo} />
        ))}
      </Suspense>
    </main>
  );
}

async function OrderStatus({ codigo }: { codigo: string }) {
  const code = normalizeOrderCode(codigo);
  if (code && code !== codigo) redirect(`/tecnologia/seguimiento/${code}`);
  const order = code ? await getPublicOrder(code) : null;

  if (!order) {
    return (
      <>
        <h1 className="font-display text-[32px] font-bold tracking-[-1px] sm:text-[40px]">No encontramos ese código</h1>
        <p className="text-[17px] leading-relaxed text-muted-foreground">
          Revisa que esté bien escrito ({codigo.slice(0, 20)}). Si el problema sigue, escríbenos por WhatsApp.
        </p>
        <TrackForm className="rounded-[22px] border border-[rgba(120,170,255,0.16)] bg-card p-6" />
      </>
    );
  }

  const step = statusStep(order.status);
  return (
    <>
      <h1 className="font-display text-[32px] font-bold tracking-[-1px] sm:text-[40px]">{statusLabels[order.status]}</h1>
      <RepairTracker code={order.code} current={step} className="w-full" />
      <dl className="grid grid-cols-2 gap-3 text-[15px]">
        <div className="flex flex-col gap-1 rounded-2xl bg-card px-4 py-3">
          <dt className="text-[13px] text-muted-foreground">Equipo</dt>
          <dd className="font-semibold">{deviceLabels[order.deviceType] ?? order.deviceType}</dd>
        </div>
        <div className="flex flex-col gap-1 rounded-2xl bg-card px-4 py-3">
          <dt className="text-[13px] text-muted-foreground">Solicitado</dt>
          <dd className="font-semibold">{dateFmt.format(order.createdAt)}</dd>
        </div>
      </dl>

      <section aria-labelledby="hist-h" className="flex flex-col gap-3">
        <h2 id="hist-h" className="font-display text-lg font-semibold">
          Historial
        </h2>
        <ol className="flex flex-col gap-2.5 border-l border-[rgba(120,170,255,0.25)] pl-5">
          {[...order.events].reverse().map((e, i) => (
            <li key={`${e.toStatus}-${i}`} className="relative flex flex-col">
              <span aria-hidden="true" className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-accent" />
              <span className="font-medium">{statusLabels[e.toStatus]}</span>
              <span className="text-[13px] text-muted-foreground">{dateFmt.format(e.createdAt)}</span>
            </li>
          ))}
        </ol>
      </section>

      <a
        href={whatsappLink(`Hola, quiero saber de mi reparación ${order.code}`)}
        className="flex h-[52px] items-center gap-2.5 self-start rounded-[14px] border border-[rgba(53,224,255,0.35)] bg-tint px-[22px] font-semibold text-foreground"
      >
        <MessageCircle aria-hidden="true" className="size-5 text-accent" />
        Preguntar por WhatsApp
      </a>
      <Link href="/tecnologia/seguimiento" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        Consultar otro código
      </Link>
    </>
  );
}

function OrderSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="flex animate-pulse flex-col gap-5">
      <div className="h-10 w-64 rounded-lg bg-card" />
      <div className="h-32 rounded-[18px] bg-card" />
      <div className="h-20 rounded-2xl bg-card" />
    </div>
  );
}
