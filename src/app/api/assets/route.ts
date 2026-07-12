import { NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET() {
  try {
    // If DATABASE_URL is not set or placeholder, return a helper alert
    if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes("placeholder")) {
      return NextResponse.json({ 
        message: "Demo Mode: Configure DATABASE_URL in .env to connect to your Neon Database instance." 
      });
    }

    const assets = await sql`SELECT * FROM assets ORDER BY id ASC`;
    return NextResponse.json(assets);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { id, name, category, serialNumber, location, condition, status, notes } = body;

    const result = await sql`
      INSERT INTO assets (id, name, category, serial_number, location, condition, status, notes)
      VALUES (${id}, ${name}, ${category}, ${serialNumber}, ${location}, ${condition}, ${status}, ${notes})
      RETURNING *
    `;
    return NextResponse.json(result[0]);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
