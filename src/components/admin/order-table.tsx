import Link from "next/link";
import { dateTime, Table } from "@/components/admin/ui";
import type { orders } from "@/db/schema";
import type { AdminLang } from "@/lib/admin-i18n";
import { formatEGP } from "@/lib/money";

export function OrderTable({
  rows,
  t,
  lang,
}: {
  rows: (typeof orders.$inferSelect)[];
  t: (text: string) => string;
  lang: AdminLang;
}) {
  if (rows.length === 0) return <p className="text-muted">{t("Nothing here yet.")}</p>;
  return (
    <Table head={[t("Order"), t("Date"), t("Customer"), t("Total"), t("Status")]}>
      {rows.map((order) => (
        <tr key={order.id}>
          <td>
            <Link href={`/admin/orders/${order.id}`} className="font-semibold underline" dir="ltr">
              {order.orderNumber}
            </Link>
          </td>
          <td>{dateTime(order.createdAt, lang)}</td>
          <td>{order.customerName}</td>
          <td dir="ltr">{formatEGP(order.total)}</td>
          <td>{t(order.status)}</td>
        </tr>
      ))}
    </Table>
  );
}
