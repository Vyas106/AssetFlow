"use server";

import sql from "@/lib/db";
import { Asset } from "@/lib/types";
import { initDatabaseTables } from "./initDb";

export async function dbGetAssets(): Promise<Asset[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM assets ORDER BY id ASC`;
    return rows.map(r => ({
      id: r.id,
      name: r.name,
      category: r.category as any,
      serialNumber: r.serial_number,
      location: r.location,
      condition: r.condition as any,
      status: r.status as any,
      assignedTo: r.assigned_to || undefined,
      assignedEmail: r.assigned_email || undefined,
      purchaseDate: r.purchase_date,
      lastMaintenance: r.last_maintenance,
      notes: r.notes || undefined,
      assetTag: r.asset_tag || undefined,
      acquisitionCost: r.acquisition_cost ? Number(r.acquisition_cost) : undefined,
      isBookable: r.is_bookable || false,
      expectedReturnDate: r.expected_return_date || undefined
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbSaveAssets(assets: Asset[]) {
  try {
    await sql`DELETE FROM assets`;
    for (const a of assets) {
      await sql`
        INSERT INTO assets (id, name, category, serial_number, location, condition, status, assigned_to, assigned_email, purchase_date, last_maintenance, notes, asset_tag, acquisition_cost, is_bookable, expected_return_date)
        VALUES (
          ${a.id}, ${a.name}, ${a.category}, ${a.serialNumber}, ${a.location}, 
          ${a.condition}, ${a.status}, ${a.assignedTo || null}, ${a.assignedEmail || null}, 
          ${a.purchaseDate}, ${a.lastMaintenance}, ${a.notes || null},
          ${a.assetTag || null}, ${a.acquisitionCost || null}, ${a.isBookable || false}, ${a.expectedReturnDate || null}
        )
      `;
    }
  } catch (e) {
    console.error("Failed to save assets to DB:", e);
  }
}

export async function dbDeleteAsset(id: string) {
  try {
    await sql`DELETE FROM assets WHERE id = ${id}`;
  } catch (e) {
    console.error("Failed to delete asset:", e);
  }
}
