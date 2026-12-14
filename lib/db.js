// Database access. Uses Neon Postgres when DATABASE_URL is set (Vercel),
// otherwise an embedded local Postgres (PGlite) stored in ./.pglite for development.
import { neon } from '@neondatabase/serverless';

let runner;
let schemaReady;

async function getRunner() {
  if (runner) return runner;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const sql = neon(url);
    runner = (text, params = []) => sql.query(text, params);
  } else {
    if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is not set');
    const { PGlite } = await import('@electric-sql/pglite');
    globalThis.__pglite ??= new PGlite('./.pglite');
    const db = globalThis.__pglite;
    runner = async (text, params = []) => (await db.query(text, params)).rows;
  }
  return runner;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL,
     pin_hash TEXT NOT NULL,
     default_account_id INT,
     failed_attempts INT NOT NULL DEFAULT 0,
     locked_until TIMESTAMPTZ,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS accounts (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL,
     owner_id INT REFERENCES users(id),
     opening_balance NUMERIC(14,2) NOT NULL DEFAULT 0,
     archived BOOLEAN NOT NULL DEFAULT false,
     sort INT NOT NULL DEFAULT 0,
     created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS categories (
     id SERIAL PRIMARY KEY,
     name TEXT NOT NULL,
     kind TEXT NOT NULL CHECK (kind IN ('expense','income')),
     icon TEXT NOT NULL DEFAULT '•',
     archived BOOLEAN NOT NULL DEFAULT false,
     sort INT NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS transactions (
     id SERIAL PRIMARY KEY,
     kind TEXT NOT NULL CHECK (kind IN ('expense','income','transfer')),
     amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
     account_id INT NOT NULL REFERENCES accounts(id),
     to_account_id INT REFERENCES accounts(id),
     category_id INT REFERENCES categories(id),
     note TEXT NOT NULL DEFAULT '',
     date DATE NOT NULL,
     user_id INT NOT NULL REFERENCES users(id),
     created_at TIMESTAMPTZ NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS tx_date_idx ON transactions (date DESC, id DESC)`,
  `CREATE INDEX IF NOT EXISTS tx_account_idx ON transactions (account_id)`,
];

export async function q(text, params) {
  const run = await getRunner();
  schemaReady ??= (async () => { for (const s of SCHEMA) await run(s); })().catch((e) => { schemaReady = undefined; throw e; });
  await schemaReady;
  return run(text, params);
}

export const num = (v) => Math.round(Number(v || 0) * 100) / 100;

// Dates follow Philippine time so "today" and "this month" match the phone.
export const TZ = 'Asia/Manila';
export const todayPH = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
export const monthPH = () => todayPH().slice(0, 7);
