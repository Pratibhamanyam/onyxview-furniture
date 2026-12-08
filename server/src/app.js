// Builds the Express application (kept separate from index.js so it can be tested).
import express from 'express';
import cors from 'cors';
import furnitureRoutes from './routes/furniture.js';
import textureRoutes from './routes/textures.js';
import { pool } from './db.js';

export const app = express();

app.use(cors());          // allow the React app (another port) to call the API
app.use(express.json());  // parse JSON request bodies into req.body

// Health check: also confirms the database is reachable.
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unreachable' });
  }
});

app.use('/api/furniture', furnitureRoutes);
app.use('/api/textures', textureRoutes);

// Unknown API route
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Central error handler: log the details, send a simple message to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});
