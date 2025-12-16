import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedCategories() {
    console.log('Seeding product categories...');

    const categories = [
        {
            name: 'Plywood',
            code: 'PLYWOOD',
            description: 'Plywood products',
            status: 'ACTIVE'
        },
        {
            name: 'Laminates',
            code: 'LAMINATES',
            description: 'Laminate products',
            status: 'ACTIVE'
        },
        {
            name: 'Veneers',
            code: 'VENEERS',
            description: 'Veneer products',
            status: 'ACTIVE'
        },
        {
            name: 'Doors',
            code: 'DOORS',
            description: 'Door products',
            status: 'ACTIVE'
        },
        {
            name: 'Composites',
            code: 'COMPOSITES',
            description: 'Composite products',
            status: 'ACTIVE'
        }
    ];

    for (const category of categories) {
        const existing = await prisma.productCategory.findUnique({
            where: { code: category.code }
        });

        if (!existing) {
            await prisma.productCategory.create({
                data: category
            });
            console.log(`Created category: ${category.name}`);
        } else {
            console.log(`Category already exists: ${category.name}`);
        }
    }

    console.log('Category seeding completed!');
}

seedCategories()
    .catch((e) => {
        console.error('Error seeding categories:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
