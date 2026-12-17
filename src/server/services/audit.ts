import type { Database } from "@/db";
import { auditLogs } from "@/db/schema";
import { newId } from "@/lib/ids";

export async function audit(
  db: Database,
  adminEmail: string,
  action: string,
  entity: string,
  entityId: string,
  details: object = {},
): Promise<void> {
  await db.insert(auditLogs).values({
    id: newId(),
    adminEmail,
    action,
    entity,
    entityId,
    detailsJson: JSON.stringify(details),
    createdAt: Date.now(),
  });
}
