import { Router } from 'express';
import { pool } from '../db.js';

const router = Router();

// GET /api/textures  -> every texture/skin a product can use
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, base_color AS "baseColor", pattern FROM textures ORDER BY id'
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

export default router;
