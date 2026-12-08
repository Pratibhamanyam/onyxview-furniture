// Creates the tables and loads the sample data.
// Run with:  npm run db:setup   (from the server folder)
import { readFile } from 'node:fs/promises';
import { pool } from '../src/db.js';

const here = new URL('.', import.meta.url);

async function run() {
  const schema = await readFile(new URL('schema.sql', here), 'utf8');
  const seed = await readFile(new URL('seed.sql', here), 'utf8');

  await pool.query(schema);
  console.log('✔ Tables created');
  await pool.query(seed);
  console.log('✔ Sample furniture and textures loaded');
}

run()
  .catch((err) => {
    console.error('✖ Database setup failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
