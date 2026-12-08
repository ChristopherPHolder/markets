/** Small, deterministic dataset for API tests. */
export const FIXTURES = `
INSERT INTO users (id, slug, name, account_type, featured, whatsapp, phone, instagram, created_at) VALUES
  ('u1', 'marina-azul', 'Marina Azul', 'distribuidor', 1, 1, '+529990000000', 'https://instagram.com/marinaazul', '2024-01-01T00:00:00.000Z'),
  ('u2', 'juan-perez', 'Juan Perez', 'particular', 0, 0, NULL, NULL, '2024-02-01T00:00:00.000Z'),
  ('u3', 'yachts-mx', 'Yachts MX', 'broker', 1, 0, NULL, NULL, '2024-03-01T00:00:00.000Z');

INSERT INTO listings (id, slug, user_id, title, description, listing_type, category, price, currency, condition, brand, boat_type, state, city, year, length_ft, images, equipment, featured, created_at) VALUES
  (1, 'sea-ray-1', 'u1', '2020 Sea Ray 250', 'Lancha impecable', 'embarcaciones-venta', 'lancha', 85000, 'USD', 'usado', 'Sea Ray', 'Bowrider', 'Yucatan', 'Progreso', 2020, 25, '["https://img/1.jpg","https://img/2.jpg"]', '["GPS"]', 1, '2024-05-01T00:00:00.000Z'),
  (2, 'azimut-2', 'u3', '2015 Azimut 50', 'Yate de lujo', 'embarcaciones-venta', 'yate', 9500000, 'MXN', 'usado', 'Azimut', 'Yate', 'Quintana Roo', 'Cancun', 2015, 50, '[]', '[]', 0, '2024-06-01T00:00:00.000Z'),
  (3, 'yamaha-3', 'u2', 'Motor Yamaha 150 HP', 'Motor fuera de borda', 'motores', 'motor', 200000, 'MXN', 'nuevo', 'Yamaha', NULL, 'Jalisco', NULL, 2024, NULL, '[]', '[]', 0, '2024-07-01T00:00:00.000Z'),
  (4, 'velero-4', 'u2', '1999 Velero Beneteau', 'Velero clasico', 'embarcaciones-venta', 'velero', NULL, NULL, 'usado', 'Beneteau', 'Velero', 'Yucatan', NULL, 1999, 32, '[]', '[]', 0, '2024-08-01T00:00:00.000Z');

UPDATE listings SET sale_status = 'vendido' WHERE id = 2;
UPDATE listings SET sale_status = 'en-venta' WHERE id IN (1, 4);

UPDATE listings SET horsepower = '150', engine_hours = 20, extra = '{"tipo":"Fuera de borda"}',
  attachments = '["https://example.com/uploads/Ficha-Tecnica-F150.pdf"]' WHERE id = 3;

INSERT INTO listings (id, slug, user_id, title, listing_type, category, status) VALUES
  (5, 'draft-5', 'u2', 'Borrador', 'embarcaciones-venta', 'lancha', 'draft');

INSERT INTO posts (slug, title, author, published_at, excerpt, content_html, categories, tags) VALUES
  ('mercury-600', 'Nuevos Motores Mercury 600 HP', 'México Marino', '2024-05-15', 'Lanzamiento', '<p>Hola</p>', '["Motores"]', '["mercury","motores"]'),
  ('muelle', 'El muelle mas largo del mundo', 'Alejandro Lopez', '2024-07-31', 'Progreso', '<p>Muelle</p>', '["Market Marino"]', '["blog"]');
`;
