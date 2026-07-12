"use server";

import sql from "@/lib/db";
import { Booking } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

export async function dbGetBookings(): Promise<Booking[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM bookings ORDER BY booking_date DESC, start_time DESC`;
    return rows.map(r => ({
      id: r.id,
      resourceId: r.resource_id,
      resourceName: r.resource_name,
      resourceCategory: r.resource_category as any,
      requestedBy: r.requested_by,
      requestedByEmail: r.requested_by_email,
      date: r.booking_date,
      startTime: r.start_time,
      endTime: r.end_time,
      status: r.status as any,
      purpose: r.purpose
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveBookings(bookings: Booking[]) {
  try {
    await sql`DELETE FROM bookings`;
    for (const b of bookings) {
      await sql`
        INSERT INTO bookings (id, resource_id, resource_name, resource_category, requested_by, requested_by_email, booking_date, start_time, end_time, status, purpose)
        VALUES (
          ${b.id}, ${b.resourceId}, ${b.resourceName}, ${b.resourceCategory}, ${b.requestedBy}, 
          ${b.requestedByEmail}, ${b.date}, ${b.startTime}, ${b.endTime}, ${b.status}, ${b.purpose}
        )
      `;
    }
  } catch (e) {
    console.error("Failed to save bookings to DB:", e);
  }
}
