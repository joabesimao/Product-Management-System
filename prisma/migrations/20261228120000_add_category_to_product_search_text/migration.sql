-- AlterTable
ALTER TABLE "Product"
  DROP COLUMN "searchText",
  ADD COLUMN "searchText" TEXT GENERATED ALWAYS AS (
    lower(regexp_replace(normalize("name" || E'\n' || "category" || E'\n' || "description", NFD), '[\u0300-\u036f]', '', 'g'))
  ) STORED;

-- CreateIndex
CREATE INDEX "Product_searchText_idx" ON "Product" USING GIN ("searchText" gin_trgm_ops);
