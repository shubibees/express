-- AlterTable
ALTER TABLE "warranty_products" ADD COLUMN     "expiryDate" TIMESTAMP(3),
ADD COLUMN     "policyId" TEXT,
ADD COLUMN     "warrantyYears" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "warranty_products_policyId_idx" ON "warranty_products"("policyId");

-- AddForeignKey
ALTER TABLE "warranty_products" ADD CONSTRAINT "warranty_products_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "warranty_policies"("id") ON DELETE SET NULL ON UPDATE CASCADE;
