-- FAKE VALUES FOR LOCAL TESTING ONLY. Never run against staging with real customers or production.
UPDATE shipping_zones SET fee = 5000 WHERE governorate IN ('Cairo', 'Giza', 'Alexandria');
INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES
  ('payment_vodafone_cash_number', 'TEST-NOT-A-REAL-NUMBER', 0),
  ('payment_instapay_address', 'test@not-a-real-address', 0);
INSERT OR REPLACE INTO coupons (id, code, type, value, free_shipping, min_subtotal, max_uses, used_count, expires_at, is_active, created_at, updated_at)
VALUES ('01FAKECOUPON0000000000000A', 'TESTONLY10', 'percent', 10, 0, 0, NULL, 0, NULL, 1, 0, 0);
