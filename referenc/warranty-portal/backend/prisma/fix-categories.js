import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function fixCategories() {
    console.log('Fixing product categories...');

    // 1. Create Categories
    const categories = [
        { name: 'Plywood', code: 'PLYWOOD', description: 'Plywood products' },
        { name: 'Laminates', code: 'LAMINATES', description: 'Laminate products' },
        { name: 'Veneers', code: 'VENEERS', description: 'Veneer products' },
        { name: 'Doors', code: 'DOORS', description: 'Door products' },
        { name: 'Composites', code: 'COMPOSITES', description: 'Composite products' }
    ];

    const categoryMap = {};

    for (const cat of categories) {
        const existing = await prisma.productCategory.findUnique({
            where: { code: cat.code }
        });

        if (!existing) {
            const newCat = await prisma.productCategory.create({
                data: {
                    ...cat,
                    status: 'ACTIVE'
                }
            });
            console.log(`Created category: ${cat.name}`);
            categoryMap[cat.code] = newCat.id;
        } else {
            console.log(`Category already exists: ${cat.name}`);
            categoryMap[cat.code] = existing.id;
        }
    }

    // 2. Update Products
    // Since we lost the 'category' column, we'll try to infer from productCode
    const products = await prisma.product.findMany();
    console.log(`Found ${products.length} products to check.`);

    for (const product of products) {
        let categoryCode = null;

        if (product.productCode.startsWith('PLY')) categoryCode = 'PLYWOOD';
        else if (product.productCode.startsWith('LAM')) categoryCode = 'LAMINATES';
        else if (product.productCode.startsWith('VEN')) categoryCode = 'VENEERS';
        else if (product.productCode.startsWith('DOOR')) categoryCode = 'DOORS';
        else if (product.productCode.startsWith('COMP')) categoryCode = 'COMPOSITES';

        if (categoryCode && categoryMap[categoryCode]) {
            // Only update if categoryId is missing or we want to force it
            // But wait, categoryId is NOT NULL in schema, so it must have some value if the row exists.
            // If migration succeeded, what value did it get?
            // If I used --create-only and then deploy, and the column was added as NOT NULL without default...
            // It should have failed if there were rows.
            // If there were no rows, then it's fine.

            // Let's just update it to be sure.
            await prisma.product.update({
                where: { id: product.id },
                data: { categoryId: categoryMap[categoryCode] }
            });
            console.log(`Updated product ${product.productCode} to category ${categoryCode}`);
        } else {
            console.warn(`Could not infer category for product ${product.productCode}`);
        }
    }

    console.log('Category fix completed!');
}

fixCategories()
    .catch((e) => {
        console.error('Error fixing categories:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
