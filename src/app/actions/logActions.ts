"use server";

import sql from "@/lib/db";
import { ActivityLog, AppNotification } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

export async function dbGetLogs(): Promise<ActivityLog[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM activity_logs ORDER BY timestamp DESC LIMIT 100`;
    return rows.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      user: r.user_name,
      action: r.action,
      details: r.details,
      type: r.type as any
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveLogs(logs: ActivityLog[]) {
  try {
    await sql`DELETE FROM activity_logs`;
    for (const l of logs) {
      await sql`
        INSERT INTO activity_logs (id, timestamp, user_name, action, details, type)
        VALUES (${l.id}, ${l.timestamp}, ${l.user}, ${l.action}, ${l.details}, ${l.type})
      `;
    }
  } catch (e) {
    console.error("Failed to save logs to DB:", e);
  }
}

export async function dbGetNotifications(): Promise<AppNotification[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM notifications ORDER BY timestamp DESC LIMIT 100`;
    return rows.map(r => ({
      id: r.id,
      timestamp: r.timestamp,
      title: r.title,
      message: r.message,
      read: r.read || false,
      type: r.type as any
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveNotifications(notifications: AppNotification[]) {
  try {
    await sql`DELETE FROM notifications`;
    for (const n of notifications) {
      await sql`
        INSERT INTO notifications (id, timestamp, title, message, read, type)
        VALUES (${n.id}, ${n.timestamp}, ${n.title}, ${n.message}, ${n.read}, ${n.type})
      `;
    }
  } catch (e) {
    console.error("Failed to save notifications to DB:", e);
  }
}
