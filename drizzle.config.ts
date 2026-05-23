import type { Config } from 'drizzle-kit';
import { config } from 'dotenv';

config({ path: '.env.local' });

export default {
  schema: './db/schema.ts',
  out: './db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? '',
  },
  // Scope to "icssd" schema only — prevents drizzle from touching public.* tables
  // (questionnaire-app's responses, hospitals, audit_log tables live in public schema)
  schemaFilter: ['icssd'],
  strict: true,
  verbose: true,
} satisfies Config;
