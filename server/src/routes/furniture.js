import { Router } from 'express';
import { pool } from '../db.js';
import { validateConfiguration } from '../validation.js';

const router = Router();

// One query used by every "read" endpoint.
// LEFT JOIN: a product without a saved configuration still appears,
// and COALESCE falls back to the product's default size and texture.
const SELECT_FURNITURE = `
  SELECT f.id,
         f.name,
         f.description,
         COALESCE(c.length_mm,  f.default_length_mm)  AS length,
         COALESCE(c.width_mm,   f.default_width_mm)   AS width,
         COALESCE(c.height_mm,  f.default_height_mm)  AS height,
         COALESCE(c.texture_id, f.default_texture_id) AS "textureId",
         f.default_length_mm  AS "defaultLength",
         f.default_width_mm   AS "defaultWidth",
         f.default_height_mm  AS "defaultHeight",
         f.default_texture_id AS "defaultTextureId",
         f.min_dimension_mm   AS "minDimension",
         f.max_dimension_mm   AS "maxDimension",
         (c.id IS NOT NULL)   AS "isCustomized",
         c.updated_at         AS "savedAt"
    FROM furniture f
    LEFT JOIN configurations c ON c.furniture_id = f.id
`;

async function findFurniture(id) {
  const { rows } = await pool.query(`${SELECT_FURNITURE} WHERE f.id = $1`, [id]);
  return rows[0];
}

function parseId(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: 'Invalid furniture id' });
    return null;
  }
  return id;
}

// GET /api/furniture  -> list of products with their current (saved or default) size
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`${SELECT_FURNITURE} ORDER BY f.id`);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/furniture/:id  -> one product with its current configuration
router.get('/:id', async (req, res, next) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;

    const item = await findFurniture(id);
    if (!item) return res.status(404).json({ error: 'Furniture not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

// PUT /api/furniture/:id/configuration  -> save new dimensions and texture
// Body: { "length": 2000, "width": 850, "height": 900, "textureId": 3 }
router.put('/:id/configuration', async (req, res, next) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;

    // 1. The product must exist (we also need its allowed size range).
    const { rows: products } = await pool.query(
      'SELECT id, min_dimension_mm, max_dimension_mm FROM furniture WHERE id = $1',
      [id]
    );
    if (products.length === 0) return res.status(404).json({ error: 'Furniture not found' });

    // 2. Validate the incoming data.
    const { value, errors } = validateConfiguration(req.body, products[0]);
    if (errors) return res.status(400).json({ error: 'Validation failed', details: errors });

    // 3. The texture must exist.
    const texture = await pool.query('SELECT id FROM textures WHERE id = $1', [value.textureId]);
    if (texture.rowCount === 0) {
      return res.status(400).json({
        error: 'Validation failed',
        details: { textureId: 'Texture does not exist' },
      });
    }

    // 4. Insert, or update if this product already has a saved configuration ("upsert").
    //    Parameterised values ($1, $2, ...) protect against SQL injection.
    await pool.query(
      `INSERT INTO configurations (furniture_id, length_mm, width_mm, height_mm, texture_id)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (furniture_id) DO UPDATE
         SET length_mm  = EXCLUDED.length_mm,
             width_mm   = EXCLUDED.width_mm,
             height_mm  = EXCLUDED.height_mm,
             texture_id = EXCLUDED.texture_id,
             updated_at = NOW()`,
      [id, value.length, value.width, value.height, value.textureId]
    );

    // 5. Send back the stored result so the UI shows exactly what is in the database.
    res.json(await findFurniture(id));
  } catch (err) {
    next(err);
  }
});

// DELETE /api/furniture/:id/configuration  -> reset the product to its default size
router.delete('/:id/configuration', async (req, res, next) => {
  try {
    const id = parseId(req, res);
    if (id === null) return;

    await pool.query('DELETE FROM configurations WHERE furniture_id = $1', [id]);
    const item = await findFurniture(id);
    if (!item) return res.status(404).json({ error: 'Furniture not found' });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

export default router;
