import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/CheckoutForm";

export const metadata: Metadata = {
  title: "Tu pedido",
  description: "Revisa tu carrito y déjanos tus datos para confirmar el pedido por WhatsApp.",
  robots: { index: false, follow: false },
};

export default function PedidoPage() {
  return (
    <main className="mx-auto max-w-[1100px] px-5 py-10 sm:px-6 sm:py-14">
      <CheckoutForm />
    </main>
  );
}
