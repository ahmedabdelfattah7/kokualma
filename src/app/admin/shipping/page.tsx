import { asc } from "drizzle-orm";
import { ApiForm } from "@/components/admin/api-form";
import { card, Field, input } from "@/components/admin/ui";
import { shippingZones } from "@/db/schema";
import { pick } from "@/lib/i18n";
import { formLabels } from "@/lib/admin-i18n";
import { requireAdmin } from "@/server/auth/page";

export default async function ShippingPage() {
  const { db, t, lang } = await requireAdmin();
  const zones = await db.select().from(shippingZones).orderBy(asc(shippingZones.governorate));
  const labels = formLabels(t);
  const areas = [
    ["cairo", "Cairo and Giza"],
    ["delta", "Delta, Alexandria and Canal"],
    ["upper", "Upper Egypt, Sinai and remote"],
  ] as const;

  return (
    <>
      <h1 className="text-2xl">{t("Shipping")}</h1>
      <section className={card}>
        <h2 className="mb-3 text-lg">{t("Price by area")}</h2>
        <ApiForm url="/api/admin/shipping/areas" method="PUT" labels={labels}>
          <div className="grid gap-3 sm:grid-cols-3">
            {areas.map(([name, label]) => (
              <Field key={name} label={t(label)}>
                <input name={name} inputMode="decimal" className={input} dir="ltr" />
              </Field>
            ))}
          </div>
        </ApiForm>
      </section>
      <p className="text-sm text-muted">{t("Empty means no delivery there.")}</p>
      <ul className="space-y-2">
        {zones.map((zone) => (
          <li key={`${zone.id}:${zone.fee}:${zone.isActive}`} className={card}>
            <ApiForm
              url={`/api/admin/shipping/${zone.id}`}
              method="PUT"
              labels={labels}
              className="flex flex-wrap items-end gap-3"
            >
              <strong className="w-36 self-center">
                {pick(lang, zone.governorate, zone.governorateAr)}
              </strong>
              <Field label={t("Fee (EGP)")}>
                <input
                  name="fee"
                  defaultValue={zone.fee == null ? "" : zone.fee / 100}
                  inputMode="decimal"
                  dir="ltr"
                  className={`${input} w-28`}
                />
              </Field>
              <label className="flex items-center gap-2 pb-2.5 text-sm">
                <input type="checkbox" name="isActive" defaultChecked={zone.isActive} />
                {t("Active")}
              </label>
            </ApiForm>
          </li>
        ))}
      </ul>
    </>
  );
}
