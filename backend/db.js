import pg from 'pg'
import { readFile } from 'node:fs/promises'

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
export const query = (sql, params = []) => pool.query(sql, params)
export async function initDb() {
  const sql = await readFile(new URL('../database/init.sql', import.meta.url), 'utf8')
  await query(sql)
}
