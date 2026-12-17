import type { Metadata } from "next";
import { ShopView } from "@/components/store/shop-view";
import { getCatalogue } from "@/server/storefront";

export const revalidate = false;

export const metadata: Metadata = {
  title: "Shop All",
  description: "Every KUKO ALMA extrait de parfum. Cash on delivery across Egypt.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const { products } = await getCatalogue();
  return <ShopView title="Shop All" active={null} products={products} />;
}
