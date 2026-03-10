import { Pool } from 'pg';

// Singleton pool — reused across requests in the same Node.js process
let pool: Pool | null = null;

function getPool(): Pool {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      // Vercel serverless: keep pool small
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }
  return pool;
}

// Generic typed query helper
export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T[]> {
  const client = getPool();
  const result = await client.query(text, params);
  return result.rows as T[];
}

// Single-row query helper — returns null if not found
export async function queryOne<T = Record<string, unknown>>(
  text: string,
  params?: unknown[]
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

// Create tables if they don't exist (called on first API request)
export async function initDb(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS conversations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      created_at TIMESTAMP DEFAULT NOW(),
      messages JSONB NOT NULL,
      lead_data JSONB,
      score INTEGER,
      status TEXT DEFAULT 'in_progress'
    )
  `);

  // Add token/cost columns to existing databases (safe — IF NOT EXISTS)
  await query(`ALTER TABLE conversations ADD COLUMN IF NOT EXISTS input_tokens INTEGER DEFAULT 0`);
  await query(`ALTER TABLE conversations ADD COLUMN IF NOT EXISTS output_tokens INTEGER DEFAULT 0`);
  await query(`ALTER TABLE conversations ADD COLUMN IF NOT EXISTS cost_usd NUMERIC(10,6) DEFAULT 0`);

  await query(`
    CREATE TABLE IF NOT EXISTS leads (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      conversation_id UUID REFERENCES conversations(id),
      created_at TIMESTAMP DEFAULT NOW(),
      name TEXT,
      email TEXT,
      company TEXT,
      project_description TEXT,
      budget_range TEXT,
      timeline TEXT,
      score INTEGER,
      sent_to_crm BOOLEAN DEFAULT FALSE
    )
  `);
}
