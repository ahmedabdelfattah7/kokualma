import type { Metadata } from "next";
import { CheckoutLoader } from "@/components/store/checkout-loader";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <main id="main" className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">Checkout</h1>
      <CheckoutLoader />
    </main>
  );
}
