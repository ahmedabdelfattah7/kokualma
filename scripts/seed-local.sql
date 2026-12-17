-- LOCAL PROTOTYPE SEED ONLY (Phase 0). Every row here is obviously fake test data.
-- Never run this against staging or production. Phase 1 replaces it with the real catalogue seed.

DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM products;
DELETE FROM categories;
DELETE FROM shipping_zones;
DELETE FROM counters;
DELETE FROM settings;

INSERT INTO categories (id, name, slug, sort_order, is_active, created_at, updated_at) VALUES
  ('01TEST000000000000000000C1', 'TEST Men', 'test-men', 1, 1, 1766000000000, 1766000000000);

INSERT INTO products (id, category_id, name, slug, inspired_by, description, price, sale_price, stock, is_featured, is_active, sort_order, created_at, updated_at) VALUES
  ('01TEST00000000000000000001', '01TEST000000000000000000C1', 'TEST Primal', 'test-primal', 'TEST Sauvage', 'Fake prototype product.', 75000, 60000, 5, 1, 1, 1, 1766000000000, 1766000000000),
  ('01TEST00000000000000000002', '01TEST000000000000000000C1', 'TEST Baron', 'test-baron', 'TEST Marbert Man', 'Fake prototype product.', 75000, NULL, 1, 0, 1, 2, 1766000000000, 1766000000000),
  ('01TEST00000000000000000003', '01TEST000000000000000000C1', 'TEST Sold Out', 'test-sold-out', 'TEST None', 'Fake prototype product.', 80000, 70000, 0, 0, 1, 3, 1766000000000, 1766000000000),
  ('01TEST00000000000000000004', '01TEST000000000000000000C1', 'TEST Inactive', 'test-inactive', 'TEST Inactive', 'Fake prototype product.', 50000, NULL, 10, 0, 0, 4, 1766000000000, 1766000000000);

-- Test shipping fees are fake (EGP 50 / EGP 70). Real fees are TODO(owner).
INSERT INTO shipping_zones (id, governorate, fee, is_active) VALUES
  ('01TEST000000000000000000Z1', 'Cairo', 5000, 1),
  ('01TEST000000000000000000Z2', 'Giza', 5000, 1),
  ('01TEST000000000000000000Z3', 'TEST Null Fee', NULL, 1),
  ('01TEST000000000000000000Z4', 'TEST Inactive Zone', 6000, 0);

INSERT INTO counters (name, value) VALUES ('order_number', 1000);

INSERT INTO settings (key, value, updated_at) VALUES
  ('free_shipping_threshold', '300000', 1766000000000);
