import { ApiForm } from "@/components/admin/api-form";
import { card, Field, input } from "@/components/admin/ui";
import { settings } from "@/db/schema";
import { formLabels } from "@/lib/admin-i18n";
import { requireAdmin } from "@/server/auth/page";

export default async function SettingsPage() {
  const { db, t } = await requireAdmin();
  const values = new Map(
    (await db.select().from(settings)).map((row) => [row.key, row.value] as const),
  );
  const threshold = values.get("free_shipping_threshold");
  const fields = [
    ["store_name", "Store name", values.get("store_name") ?? "KUKO ALMA"],
    ["notification_emails", "Emails that receive new orders", values.get("notification_emails")],
    [
      "free_shipping_threshold",
      "Free shipping above (EGP)",
      threshold ? Number(threshold) / 100 : "",
    ],
    [
      "payment_vodafone_cash_number",
      "Vodafone Cash number",
      values.get("payment_vodafone_cash_number"),
    ],
    ["payment_instapay_address", "InstaPay address", values.get("payment_instapay_address")],
    ["whatsapp_number", "WhatsApp number", values.get("whatsapp_number")],
  ] as const;

  return (
    <>
      <h1 className="text-2xl">{t("Settings")}</h1>
      <section className={card}>
        <ApiForm url="/api/admin/settings" method="PUT" labels={formLabels(t)}>
          {fields.map(([name, label, value]) => (
            <Field key={name} label={t(label)}>
              <input name={name} defaultValue={value ?? ""} dir="ltr" className={input} />
            </Field>
          ))}
        </ApiForm>
      </section>
    </>
  );
}
