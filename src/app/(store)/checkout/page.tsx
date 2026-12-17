import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { CheckoutForm } from "@/components/store/checkout-form";
import { getDb, getEnv } from "@/db";
import { shippingZones } from "@/db/schema";
import type { PaymentMethod } from "@/lib/payment";
import { readTransferDestinations } from "@/server/services/quote";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const db = await getDb();
  const env = await getEnv();
  const zones = await db
    .select({ governorate: shippingZones.governorate, fee: shippingZones.fee })
    .from(shippingZones)
    .where(eq(shippingZones.isActive, true))
    .orderBy(asc(shippingZones.governorate));
  const transfers = await readTransferDestinations(db);
  const methods: PaymentMethod[] = ["cod", ...(Object.keys(transfers) as PaymentMethod[])];

  return (
    <main id="main" className="mx-auto max-w-5xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl">Checkout</h1>
      <CheckoutForm
        governorates={zones.map((zone) => ({
          name: zone.governorate,
          deliverable: zone.fee != null,
        }))}
        methods={methods}
        turnstileSiteKey={env.TURNSTILE_SITE_KEY || null}
      />
    </main>
  );
}
