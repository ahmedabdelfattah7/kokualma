import type { Metadata } from "next";
import { CartView } from "@/components/store/cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default function CartPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">Your cart</h1>
      <CartView />
    </main>
  );
}
