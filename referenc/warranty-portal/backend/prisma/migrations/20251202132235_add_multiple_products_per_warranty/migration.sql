/*
  Warnings:

  - You are about to drop the column `productCategory` on the `warranties` table. All the data in the column will be lost.
  - You are about to drop the column `productId` on the `warranties` table. All the data in the column will be lost.
  - You are about to drop the column `productName` on the `warranties` table. All the data in the column will be lost.
  - You are about to drop the column `quantity` on the `warranties` table. All the data in the column will be lost.
  - You are about to drop the column `productType` on the `warranty_products` table. All the data in the column will be lost.
  - Made the column `warrantyPeriod` on table `warranties` required. This step will fail if there are existing NULL values in that column.
  - Added the required column `productCategory` to the `warranty_products` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "warranties" DROP CONSTRAINT "warranties_productId_fkey";

-- DropIndex
DROP INDEX "warranties_productId_idx";

-- AlterTable
ALTER TABLE "warranties" DROP COLUMN "productCategory",
DROP COLUMN "productId",
DROP COLUMN "productName",
DROP COLUMN "quantity",
ALTER COLUMN "warrantyPeriod" SET NOT NULL;

-- AlterTable
ALTER TABLE "warranty_products" DROP COLUMN "productType",
ADD COLUMN     "productCategory" TEXT NOT NULL;
