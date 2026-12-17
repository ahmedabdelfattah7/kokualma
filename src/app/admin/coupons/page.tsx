import { desc } from "drizzle-orm";
import { ActionButton, ApiForm } from "@/components/admin/api-form";
import { card, dateTime, Field, input, Table } from "@/components/admin/ui";
import { coupons } from "@/db/schema";
import { formLabels } from "@/lib/admin-i18n";
import { formatEGP } from "@/lib/money";
import { requireAdmin } from "@/server/auth/page";

export default async function CouponsPage() {
  const { db, t, lang } = await requireAdmin();
  const rows = await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  const labels = formLabels(t);

  return (
    <>
      <h1 className="text-2xl">{t("Coupons")}</h1>
      {rows.length === 0 ? (
        <p className="text-muted">{t("Nothing here yet.")}</p>
      ) : (
        <Table head={[t("Code"), t("Value"), t("Used"), t("Expires on"), t("Active")]}>
          {rows.map((coupon) => (
            <tr key={coupon.id}>
              <td dir="ltr">{coupon.code}</td>
              <td dir="ltr">
                {coupon.type === "percent" ? `${coupon.value}%` : formatEGP(coupon.value)}
              </td>
              <td>
                {coupon.usedCount}
                {coupon.maxUses ? ` / ${coupon.maxUses}` : ""}
              </td>
              <td>{coupon.expiresAt ? dateTime(coupon.expiresAt, lang) : "—"}</td>
              <td>
                <ActionButton url={`/api/admin/coupons/${coupon.id}/toggle`} labels={labels}>
                  {coupon.isActive ? t("Turn off") : t("Turn on")}
                </ActionButton>
              </td>
            </tr>
          ))}
        </Table>
      )}
      <section className={card}>
        <h2 className="mb-3 text-lg">{t("New coupon")}</h2>
        <ApiForm url="/api/admin/coupons" labels={labels}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={t("Code")}>
              <input name="code" required maxLength={40} dir="ltr" className={input} />
            </Field>
            <Field label={t("Type")}>
              <select name="type" className={input}>
                <option value="percent">{t("Percent")}</option>
                <option value="fixed">{t("Fixed amount")}</option>
              </select>
            </Field>
            <Field label={t("Value")}>
              <input name="value" required inputMode="numeric" dir="ltr" className={input} />
            </Field>
            <Field label={t("Minimum order (EGP)")}>
              <input name="minSubtotal" inputMode="decimal" dir="ltr" className={input} />
            </Field>
            <Field label={t("Maximum uses")}>
              <input name="maxUses" inputMode="numeric" dir="ltr" className={input} />
            </Field>
            <Field label={t("Expires on")}>
              <input name="expiresOn" type="date" className={input} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="freeShipping" />
            {t("Free shipping")}
          </label>
        </ApiForm>
      </section>
    </>
  );
}
