-- OnyxView furniture configurator: database schema (PostgreSQL)
-- Safe to run more than once.

-- Textures / skins a product can be finished in (lookup table).
CREATE TABLE IF NOT EXISTS textures (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(50)  NOT NULL UNIQUE,
  base_color  VARCHAR(7)   NOT NULL,          -- hex colour, e.g. #A0522D
  pattern     VARCHAR(20)  NOT NULL DEFAULT 'plain'
              CHECK (pattern IN ('plain', 'wood', 'fabric', 'leather'))
);

-- The furniture catalogue: each product with its default (factory) size
-- and the allowed range for each dimension. All sizes are in millimetres.
CREATE TABLE IF NOT EXISTS furniture (
  id                 SERIAL PRIMARY KEY,
  name               VARCHAR(100) NOT NULL UNIQUE,
  description        TEXT,
  default_length_mm  INTEGER NOT NULL CHECK (default_length_mm > 0),
  default_width_mm   INTEGER NOT NULL CHECK (default_width_mm  > 0),
  default_height_mm  INTEGER NOT NULL CHECK (default_height_mm > 0),
  min_dimension_mm   INTEGER NOT NULL DEFAULT 300,
  max_dimension_mm   INTEGER NOT NULL DEFAULT 3000,
  default_texture_id INTEGER NOT NULL REFERENCES textures(id)
);

-- The user's saved configuration for a product.
-- One row per product (UNIQUE furniture_id): saving again updates the row.
CREATE TABLE IF NOT EXISTS configurations (
  id           SERIAL PRIMARY KEY,
  furniture_id INTEGER NOT NULL UNIQUE REFERENCES furniture(id) ON DELETE CASCADE,
  length_mm    INTEGER NOT NULL CHECK (length_mm > 0),
  width_mm     INTEGER NOT NULL CHECK (width_mm  > 0),
  height_mm    INTEGER NOT NULL CHECK (height_mm > 0),
  texture_id   INTEGER NOT NULL REFERENCES textures(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
