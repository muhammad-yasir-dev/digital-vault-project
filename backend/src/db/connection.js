const { Pool } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// ══════════════════════════════════════
// DATABASE CONNECTION POOL
// ══════════════════════════════════════
const isProduction = process.env.NODE_ENV === 'production';

const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: isProduction ? { rejectUnauthorized: false } : false,
      }
    : {
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 5432,
        database: process.env.DB_NAME || 'digital_vault',
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || '12345',
      }
);

// Test connection on startup
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Database connection failed:', err.message);
    return;
  }
  console.log('✅ Database connected successfully!');
  release();
});

// ══════════════════════════════════════
// QUERY HELPER
// ══════════════════════════════════════
const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log(`Query executed in ${duration}ms`);
    return result;
  } catch (error) {
    console.error('Database query error:', error.message);
    throw error;
  }
};

// Get a client for transactions
const getClient = async () => {
  const client = await pool.connect();
  const originalQuery = client.query.bind(client);
  const release = client.release.bind(client);

  client.release = () => {
    client.query = originalQuery;
    client.release = release;
    return release();
  };

  return client;
};

module.exports = { query, getClient, pool };