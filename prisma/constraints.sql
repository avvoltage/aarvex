-- Rules Prisma can't express. Apply once after the first migration:
--   npx prisma migrate dev --create-only --name constraints
-- then paste this file's contents into the new migration.sql and run `npx prisma migrate dev`.

ALTER TABLE "Review"      ADD CONSTRAINT review_rating_range     CHECK ("rating" BETWEEN 1 AND 5);
ALTER TABLE "Inventory"   ADD CONSTRAINT inventory_non_negative  CHECK ("available" >= 0 AND "reserved" >= 0);
ALTER TABLE "CartItem"    ADD CONSTRAINT cart_item_quantity      CHECK ("quantity" > 0);
ALTER TABLE "OrderItem"   ADD CONSTRAINT order_item_quantity     CHECK ("quantity" > 0);
ALTER TABLE "Product"     ADD CONSTRAINT product_price_positive  CHECK ("price" >= 0 AND ("regularPrice" IS NULL OR "regularPrice" >= "price"));
ALTER TABLE "Order"       ADD CONSTRAINT order_amounts_valid     CHECK ("subtotal" >= 0 AND "discount" >= 0 AND "shippingFee" >= 0 AND "total" >= 0);

-- Fast product search by name, brand text and SKU for the initial catalogue.
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX product_name_trgm ON "Product" USING gin ("name" gin_trgm_ops);
CREATE INDEX product_sku_trgm  ON "Product" USING gin ("sku" gin_trgm_ops);
