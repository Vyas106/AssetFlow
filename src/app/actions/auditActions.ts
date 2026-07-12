"use server";

import sql from "@/lib/db";
import { AuditCycle } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

export async function dbGetAudits(): Promise<AuditCycle[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM audit_cycles ORDER BY start_date DESC`;
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      startDate: r.start_date,
      status: r.status as any,
      checklist: r.checklist
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveAudits(audits: AuditCycle[]) {
  try {
    await sql`DELETE FROM audit_cycles`;
    for (const a of audits) {
      await sql`
        INSERT INTO audit_cycles (id, name, start_date, status, checklist)
        VALUES (${a.id}, ${a.name}, ${a.startDate}, ${a.status}, ${JSON.stringify(a.checklist)}::jsonb)
      `;
    }
  } catch (e) {
    console.error("Failed to save audits to DB:", e);
  }
}
