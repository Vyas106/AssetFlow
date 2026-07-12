"use server";

import sql from "@/lib/db";
import { MaintenanceTicket } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

export async function dbGetTickets(): Promise<MaintenanceTicket[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM maintenance_tickets ORDER BY reported_date DESC`;
    return rows.map(r => ({
      id: r.id,
      assetId: r.asset_id,
      assetName: r.asset_name,
      reportedBy: r.reported_by,
      reportedDate: r.reported_date,
      issueDescription: r.issue_description,
      priority: r.priority as any,
      status: r.status as any,
      costEstimate: r.cost_estimate ? Number(r.cost_estimate) : undefined,
      completionDate: r.completion_date || undefined,
      notes: r.notes || undefined,
      technician: r.technician || undefined
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveTickets(tickets: MaintenanceTicket[]) {
  try {
    await sql`DELETE FROM maintenance_tickets`;
    for (const t of tickets) {
      await sql`
        INSERT INTO maintenance_tickets (id, asset_id, asset_name, reported_by, reported_date, issue_description, priority, status, cost_estimate, completion_date, notes, technician)
        VALUES (
          ${t.id}, ${t.assetId}, ${t.assetName}, ${t.reportedBy}, ${t.reportedDate}, 
          ${t.issueDescription}, ${t.priority}, ${t.status}, ${t.costEstimate || null}, 
          ${t.completionDate || null}, ${t.notes || null}, ${t.technician || null}
        )
      `;
    }
  } catch (e) {
    console.error("Failed to save tickets to DB:", e);
  }
}
