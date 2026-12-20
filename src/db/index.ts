import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const url = process.env.TURSO_DATABASE_URL || "file:./local.db";
const authToken = process.env.TURSO_AUTH_TOKEN;

export const client = createClient({
  url,
  authToken,
});

export const db = drizzle(client, { schema });

let initPromise: Promise<void> | null = null;

/**
 * Ensures all required LibSQL tables exist. Safe to call multiple times;
 * runs once per server process.
 */
export function ensureSchema(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    await client.batch(
      [
        `CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'learner',
          department TEXT NOT NULL DEFAULT 'General',
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS training_programs (
          id TEXT PRIMARY KEY,
          slug TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'general',
          difficulty TEXT NOT NULL DEFAULT 'beginner',
          difficulty_tier TEXT NOT NULL DEFAULT 'basic',
          education_level TEXT NOT NULL DEFAULT 'grades-6-10',
          estimated_minutes INTEGER NOT NULL DEFAULT 15,
          is_published INTEGER NOT NULL DEFAULT 1,
          created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS training_modules (
          id TEXT PRIMARY KEY,
          program_id TEXT NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
          order_index INTEGER NOT NULL DEFAULT 0,
          title TEXT NOT NULL,
          type TEXT NOT NULL DEFAULT 'lesson',
          content_markdown TEXT NOT NULL DEFAULT '',
          quiz_json TEXT,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS scenarios (
          id TEXT PRIMARY KEY,
          slug TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          channel TEXT NOT NULL DEFAULT 'email',
          difficulty TEXT NOT NULL DEFAULT 'medium',
          difficulty_tier TEXT NOT NULL DEFAULT 'intermediate',
          education_level TEXT NOT NULL DEFAULT 'grades-11-12',
          category TEXT NOT NULL DEFAULT 'phishing',
          is_phish INTEGER NOT NULL DEFAULT 1,
          payload_json TEXT NOT NULL,
          red_flags_json TEXT NOT NULL DEFAULT '[]',
          created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS simulation_events (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          guest_session_id TEXT,
          scenario_id TEXT NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
          action TEXT NOT NULL,
          is_correct INTEGER,
          response_time_ms INTEGER,
          metadata_json TEXT,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS training_progress (
          id TEXT PRIMARY KEY,
          user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
          guest_session_id TEXT,
          program_id TEXT NOT NULL REFERENCES training_programs(id) ON DELETE CASCADE,
          module_id TEXT NOT NULL REFERENCES training_modules(id) ON DELETE CASCADE,
          completed INTEGER NOT NULL DEFAULT 0,
          score INTEGER,
          completed_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS safety_settings (
          id TEXT PRIMARY KEY,
          metadata_only_credentials INTEGER NOT NULL DEFAULT 1,
          allow_custom_smtp INTEGER NOT NULL DEFAULT 0,
          allowed_domains_json TEXT NOT NULL DEFAULT '[]',
          updated_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS campaigns (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          channel TEXT NOT NULL DEFAULT 'email',
          scenario_id TEXT REFERENCES scenarios(id) ON DELETE SET NULL,
          mode TEXT NOT NULL DEFAULT 'sandbox',
          status TEXT NOT NULL DEFAULT 'active',
          target_count INTEGER NOT NULL DEFAULT 0,
          created_by TEXT REFERENCES users(id) ON DELETE SET NULL,
          created_at INTEGER NOT NULL
        )`,
        `CREATE TABLE IF NOT EXISTS tracking_tokens (
          token TEXT PRIMARY KEY,
          campaign_id TEXT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
          target_label TEXT NOT NULL,
          opened_at INTEGER,
          submitted_at INTEGER,
          metadata_json TEXT,
          created_at INTEGER NOT NULL
        )`,
      ],
      "write"
    );

    // Safe additive migrations for existing local.db files created before tier columns
    const migrations = [
      `ALTER TABLE training_programs ADD COLUMN difficulty_tier TEXT NOT NULL DEFAULT 'basic'`,
      `ALTER TABLE training_programs ADD COLUMN education_level TEXT NOT NULL DEFAULT 'grades-6-10'`,
      `ALTER TABLE scenarios ADD COLUMN difficulty_tier TEXT NOT NULL DEFAULT 'intermediate'`,
      `ALTER TABLE scenarios ADD COLUMN education_level TEXT NOT NULL DEFAULT 'grades-11-12'`,
    ];
    for (const stmt of migrations) {
      try {
        await client.execute(stmt);
      } catch {
        // Column already exists
      }
    }
  })();
  return initPromise;
}
