// Single shared PostgreSQL connection pool used by the whole API.
import 'dotenv/config';
import pg from 'pg';

const connectionString =
  process.env.DATABASE_URL || 'postgres://onyxview:onyxview@localhost:5432/onyxview';

export const pool = new pg.Pool({ connectionString });
