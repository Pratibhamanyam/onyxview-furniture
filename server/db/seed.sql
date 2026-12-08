-- Sample data. ON CONFLICT DO NOTHING keeps this safe to run more than once
-- and never overwrites a configuration the user has saved.

INSERT INTO textures (name, base_color, pattern) VALUES
  ('Natural Oak',     '#C8A165', 'wood'),
  ('Dark Walnut',     '#5C3A21', 'wood'),
  ('Grey Fabric',     '#8A8D91', 'fabric'),
  ('Navy Fabric',     '#2E3A59', 'fabric'),
  ('Tan Leather',     '#A0642D', 'leather'),
  ('White Laminate',  '#EDEAE4', 'plain')
ON CONFLICT (name) DO NOTHING;

INSERT INTO furniture
  (name, description, default_length_mm, default_width_mm, default_height_mm,
   min_dimension_mm, max_dimension_mm, default_texture_id)
VALUES
  ('Sofa',        'Three-seater living room sofa',      1800,  800,  850, 300, 3000,
     (SELECT id FROM textures WHERE name = 'Grey Fabric')),
  ('Wardrobe',    'Two-door bedroom wardrobe',          1200,  600, 2100, 300, 2700,
     (SELECT id FROM textures WHERE name = 'Natural Oak')),
  ('Study Table', 'Work and study desk',                1200,  600,  750, 300, 2400,
     (SELECT id FROM textures WHERE name = 'Dark Walnut')),
  ('Bed',         'Queen size bed frame',               2000, 1500,  900, 300, 2400,
     (SELECT id FROM textures WHERE name = 'White Laminate'))
ON CONFLICT (name) DO NOTHING;
