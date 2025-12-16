-- DropForeignKey
ALTER TABLE "warranties" DROP CONSTRAINT "warranties_productId_fkey";

-- AlterTable
ALTER TABLE "warranties" ALTER COLUMN "productId" DROP NOT NULL,
ALTER COLUMN "productName" DROP NOT NULL,
ALTER COLUMN "productCategory" DROP NOT NULL,
ALTER COLUMN "quantity" DROP NOT NULL,
ALTER COLUMN "warrantyPeriod" DROP NOT NULL;

-- CreateTable
CREATE TABLE "warranty_products" (
    "id" TEXT NOT NULL,
    "warrantyId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "productType" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warranty_products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "warranty_products_warrantyId_idx" ON "warranty_products"("warrantyId");

-- CreateIndex
CREATE INDEX "warranty_products_productId_idx" ON "warranty_products"("productId");

-- AddForeignKey
ALTER TABLE "warranties" ADD CONSTRAINT "warranties_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_products" ADD CONSTRAINT "warranty_products_warrantyId_fkey" FOREIGN KEY ("warrantyId") REFERENCES "warranties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "warranty_products" ADD CONSTRAINT "warranty_products_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
