// Database connection and configuration for Drizzle ORM with Supabase
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';

// Environment variables
const DATABASE_URL = process.env.DATABASE_URL;
const SUPABASE_DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD;

if (!DATABASE_URL && !SUPABASE_DB_PASSWORD) {
  throw new Error('DATABASE_URL or SUPABASE_DB_PASSWORD must be set');
}

// For local development with Supabase
const getConnectionString = (): string => {
  if (DATABASE_URL) {
    return DATABASE_URL;
  }
  
  // Local Supabase connection
  return `postgresql://postgres:${SUPABASE_DB_PASSWORD}@localhost:54322/postgres`;
};

// Create PostgreSQL connection
const client = postgres(getConnectionString(), {
  max: 20,
  idle_timeout: 20,
  connect_timeout: 10,
  // For production, enable SSL
  ssl: process.env.NODE_ENV === 'production' ? 'require' : false,
});

// Create Drizzle instance with schema
export const db = drizzle(client, { 
  schema,
  // Enable logging in development
  logger: process.env.NODE_ENV === 'development'
});

// Export schema for use in other files
export * from './schema.js';

// Connection test function
export const testConnection = async (): Promise<boolean> => {
  try {
    await client`SELECT 1`;
    console.log('✅ Database connection successful');
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error);
    return false;
  }
};

// Graceful shutdown
export const closeConnection = async (): Promise<void> => {
  try {
    await client.end();
    console.log('✅ Database connection closed gracefully');
  } catch (error) {
    console.error('❌ Error closing database connection:', error);
  }
};