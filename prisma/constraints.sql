-- Rules Prisma can't express itself. Safe to run on every deploy: each step checks whether it is already done.
-- (Run automatically by `npm run vercel-build`.)

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'review_rating_range') THEN
    ALTER TABLE "Review" ADD CONSTRAINT review_rating_range CHECK ("rating" BETWEEN 1 AND 5);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'inventory_non_negative') THEN
    ALTER TABLE "Inventory" ADD CONSTRAINT inventory_non_negative CHECK ("available" >= 0 AND "reserved" >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cart_item_quantity') THEN
    ALTER TABLE "CartItem" ADD CONSTRAINT cart_item_quantity CHECK ("quantity" > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_item_quantity') THEN
    ALTER TABLE "OrderItem" ADD CONSTRAINT order_item_quantity CHECK ("quantity" > 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'product_price_positive') THEN
    ALTER TABLE "Product" ADD CONSTRAINT product_price_positive CHECK ("price" >= 0 AND ("regularPrice" IS NULL OR "regularPrice" >= "price"));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'order_amounts_valid') THEN
    ALTER TABLE "Order" ADD CONSTRAINT order_amounts_valid CHECK ("subtotal" >= 0 AND "discount" >= 0 AND "shippingFee" >= 0 AND "total" >= 0);
  END IF;
END $$;

-- Faster product search. If the database doesn't allow this extension, search still works, just without the speed-up.
DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  CREATE INDEX IF NOT EXISTS product_name_trgm ON "Product" USING gin ("name" gin_trgm_ops);
  CREATE INDEX IF NOT EXISTS product_sku_trgm ON "Product" USING gin ("sku" gin_trgm_ops);
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipping search indexes: %', SQLERRM;
END $$;
