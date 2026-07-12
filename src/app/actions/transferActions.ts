"use server";

import sql from "@/lib/db";
import { initDatabaseTables } from "./initDb";

export interface TransferRequest {
  id: string;
  assetId: string;
  assetName: string;
  currentHolderEmail: string;
  targetHolderEmail: string;
  targetHolderName: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  requestDate: string;
}

export async function dbGetTransferRequests(): Promise<TransferRequest[]> {
  await initDatabaseTables();
  try {
    const rows = await sql`SELECT * FROM transfer_requests ORDER BY request_date DESC`;
    return rows.map(r => ({
      id: r.id,
      assetId: r.asset_id,
      assetName: r.asset_name,
      currentHolderEmail: r.current_holder_email,
      targetHolderEmail: r.target_holder_email,
      targetHolderName: r.target_holder_name,
      status: r.status as any,
      requestDate: r.request_date
    }));
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function dbCreateTransferRequest(req: TransferRequest) {
  try {
    await sql`
      INSERT INTO transfer_requests (id, asset_id, asset_name, current_holder_email, target_holder_email, target_holder_name, status, request_date)
      VALUES (${req.id}, ${req.assetId}, ${req.assetName}, ${req.currentHolderEmail}, ${req.targetHolderEmail}, ${req.targetHolderName}, ${req.status}, ${req.requestDate})
    `;
  } catch (e) {
    console.error("Failed to create transfer request:", e);
  }
}

export async function dbUpdateTransferRequestStatus(id: string, status: 'Approved' | 'Rejected') {
  try {
    await sql`UPDATE transfer_requests SET status = ${status} WHERE id = ${id}`;
  } catch (e) {
    console.error("Failed to update transfer request status:", e);
  }
}
