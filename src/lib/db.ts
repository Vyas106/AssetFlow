import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  console.warn("WARNING: DATABASE_URL is not set. Database operations will fail until configured.");
}

const databaseUrl = process.env.DATABASE_URL || '';
const sql = neon(databaseUrl);

export default sql;
