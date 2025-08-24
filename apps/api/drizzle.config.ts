import type { Config } from 'drizzle-kit';

export default {
  schema: './src/db/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || `postgresql://postgres:${process.env.SUPABASE_DB_PASSWORD}@localhost:54322/postgres`,
  },
  // Use Supabase migrations directory
  schemaFilter: ['public'],
  tablesFilter: ['!auth.*'], // Exclude Supabase auth tables
  verbose: true,
  strict: true,
} satisfies Config;