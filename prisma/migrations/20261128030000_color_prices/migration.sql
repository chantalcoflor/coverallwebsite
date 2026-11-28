-- Per-color prices (price list with a price for every color, Nov 2026).
-- null = use the product's Custom Color variant price.
ALTER TABLE "ProductColor" ADD COLUMN "priceCentavos" INTEGER;
