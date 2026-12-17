import { desc } from "drizzle-orm";
import { dateTime, Table } from "@/components/admin/ui";
import { auditLogs } from "@/db/schema";
import { requireAdmin } from "@/server/auth/page";

export default async function AuditPage() {
  const { db, t, lang } = await requireAdmin();
  const rows = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200);

  return (
    <>
      <h1 className="text-2xl">{t("Activity")}</h1>
      <Table head={[t("Date"), t("Who"), t("Change")]}>
        {rows.map((row) => (
          <tr key={row.id}>
            <td>{dateTime(row.createdAt, lang)}</td>
            <td dir="ltr">{row.adminEmail}</td>
            <td dir="ltr" className="break-all">
              {row.action} {row.detailsJson === "{}" ? "" : row.detailsJson}
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}
