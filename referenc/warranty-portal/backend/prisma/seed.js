import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Hash password function
  const hashPassword = async (password) => {
    const salt = await bcrypt.genSalt(10);
    return await bcrypt.hash(password, salt);
  };

  // Clear existing data
  console.log('Clearing existing data...');
  // Delete in order of dependencies (child first)
  await prisma.activityLog.deleteMany();
  await prisma.feedback.deleteMany();
  await prisma.warrantyProduct.deleteMany();
  await prisma.warranty.deleteMany();
  await prisma.warrantyPolicy.deleteMany();
  await prisma.product.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.dealer.deleteMany();
  await prisma.user.deleteMany();

  // Create Admin User
  console.log('Creating admin user...');
  const adminPassword = await hashPassword('admin123');
  const admin = await prisma.user.create({
    data: {
      email: 'admin@centuryply.com',
      password: adminPassword,
      name: 'System Admin',
      role: 'ADMIN',
      mobileNumber: '9999999999',
      city: 'Mumbai',
      status: 'ACTIVE'
    }
  });

  // Create MIS User
  console.log('Creating MIS user...');
  const misPassword = await hashPassword('mis123');
  const mis = await prisma.user.create({
    data: {
      email: 'mis@centuryply.com',
      password: misPassword,
      name: 'MIS User',
      role: 'MIS',
      mobileNumber: '9999999998',
      city: 'Kolkata',
      status: 'ACTIVE'
    }
  });

  // Create Dealers with Users (Separate Table)
  console.log('Creating dealers...');
  const dealerPassword = await hashPassword('dealer123');

  const dealer1User = await prisma.user.create({
    data: {
      email: 'rajesh@mumbaiwood.com',
      password: dealerPassword,
      name: 'Rajesh Kumar',
      role: 'DEALER',
      mobileNumber: '9876543210',
      city: 'Mumbai',
      status: 'ACTIVE'
    }
  });

  const dealer1 = await prisma.dealer.create({
    data: {
      dealerCode: 'DLR001',
      dealerName: 'Mumbai Wood Suppliers',
      contactPerson: 'Rajesh Kumar',
      mobileNumber: '9876543210',
      email: 'rajesh@mumbaiwood.com',
      city: 'Mumbai',
      state: 'Maharashtra',
      address: 'Shop No. 45, Goregaon Wood Market, Mumbai',
      pincode: '400063',
      status: 'ACTIVE',
      userId: dealer1User.id
    }
  });

  const dealer2User = await prisma.user.create({
    data: {
      email: 'amit@delhiply.com',
      password: dealerPassword,
      name: 'Amit Sharma',
      role: 'DEALER',
      mobileNumber: '9876543211',
      city: 'Delhi',
      status: 'ACTIVE'
    }
  });

  const dealer2 = await prisma.dealer.create({
    data: {
      dealerCode: 'DLR002',
      dealerName: 'Delhi Ply House',
      contactPerson: 'Amit Sharma',
      mobileNumber: '9876543211',
      email: 'amit@delhiply.com',
      city: 'Delhi',
      state: 'Delhi',
      address: '123, Kirti Nagar Furniture Market, New Delhi',
      pincode: '110015',
      status: 'ACTIVE',
      userId: dealer2User.id
    }
  });

  // Create Customer Users
  console.log('Creating customer users...');
  const customerPassword = await hashPassword('customer123');

  const customer1 = await prisma.user.create({
    data: {
      email: 'vikram.singh@email.com',
      password: customerPassword,
      name: 'Vikram Singh',
      role: 'CUSTOMER',
      mobileNumber: '9876543220',
      city: 'Mumbai',
      status: 'ACTIVE'
    }
  });

  const customer2 = await prisma.user.create({
    data: {
      email: 'sneha.patel@email.com',
      password: customerPassword,
      name: 'Sneha Patel',
      role: 'CUSTOMER',
      mobileNumber: '9123456799',
      city: 'Ahmedabad',
      status: 'ACTIVE'
    }
  });

  // Create Categories
  console.log('Creating categories...');
  const categories = await Promise.all([
    prisma.productCategory.create({
      data: { name: 'Plywood', code: 'PLYWOOD', description: 'Plywood products', status: 'ACTIVE' }
    }),
    prisma.productCategory.create({
      data: { name: 'Laminates', code: 'LAMINATES', description: 'Laminate products', status: 'ACTIVE' }
    }),
    prisma.productCategory.create({
      data: { name: 'Veneers', code: 'VENEERS', description: 'Veneer products', status: 'ACTIVE' }
    }),
    prisma.productCategory.create({
      data: { name: 'Doors', code: 'DOORS', description: 'Door products', status: 'ACTIVE' }
    })
  ]);

  const [plywood, laminates, veneers, doors] = categories;

  // Create Products
  console.log('Creating products...');
  const products = await Promise.all([
    // Plywood
    prisma.product.create({
      data: {
        productCode: 'PLY001',
        categoryId: plywood.id,
        name: 'Club Prime',
        warrantyYears: 25,
        policyNumber: 'CP-PLY-25Y-001',
        description: 'Premium grade plywood with superior quality',
        status: 'ACTIVE'
      }
    }),
    prisma.product.create({
      data: {
        productCode: 'PLY002',
        categoryId: plywood.id,
        name: 'Sainik 710',
        warrantyYears: 15,
        policyNumber: 'CP-PLY-15Y-002',
        description: 'BWP grade plywood with enhanced durability',
        status: 'ACTIVE'
      }
    }),
    // Laminates
    prisma.product.create({
      data: {
        productCode: 'LAM001',
        categoryId: laminates.id,
        name: 'Lookbook – 1mm Laminates',
        warrantyYears: 10,
        policyNumber: 'CP-LAM-10Y-001',
        description: 'Premium 1mm decorative laminates',
        status: 'ACTIVE'
      }
    }),
    // Veneers
    prisma.product.create({
      data: {
        productCode: 'VEN001',
        categoryId: veneers.id,
        name: 'Natzura Woods',
        warrantyYears: 5,
        policyNumber: 'CP-VEN-05Y-001',
        description: 'Natural wood veneers',
        status: 'ACTIVE'
      }
    })
  ]);

  const [clubPrime, sainik710, lookbook, natzura] = products;

  // Create Warranty Policies
  console.log('Creating warranty policies...');
  const policies = await Promise.all([
    prisma.warrantyPolicy.create({
      data: {
        policyNumber: 'POL-2025-001',
        productId: clubPrime.id,
        warrantyYears: 25,
        validFrom: new Date('2025-01-01'),
        validTo: new Date('2030-12-31'),
        status: 'ACTIVE',
        description: '25-year warranty for Club Prime'
      }
    }),
    prisma.warrantyPolicy.create({
      data: {
        policyNumber: 'POL-2025-002',
        productId: sainik710.id,
        warrantyYears: 15,
        validFrom: new Date('2025-01-01'),
        validTo: new Date('2040-12-31'),
        status: 'ACTIVE',
        description: '15-year warranty for Sainik 710'
      }
    })
  ]);

  const [policyClubPrime, policySainik] = policies;

  // Create Warranties with WarrantyProducts
  console.log('Creating warranties...');

  // Warranty 1: Customer 1, Dealer 1, Club Prime (25 years)
  const warranty1 = await prisma.warranty.create({
    data: {
      warrantyNumber: 'WAR-2025-001',
      customerName: customer1.name,
      mobileNumber: customer1.mobileNumber || '',
      email: customer1.email,
      address: '123, Customer Address, Mumbai',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400001',
      invoiceNumber: 'INV-001',
      invoiceDate: new Date('2025-01-15'),
      invoiceAmount: 50000,
      dealerId: dealer1.id,
      dealerCode: dealer1.dealerCode,
      dealerName: dealer1.dealerName,
      userId: customer1.id,
      status: 'APPROVED',
      warrantyPeriod: 25,
      policyId: policyClubPrime.id,
      submittedDate: new Date('2025-01-16'),
      validatedDate: new Date('2025-01-17'),
      validatedBy: admin.id,
      products: {
        create: [
          {
            productId: clubPrime.id,
            productName: clubPrime.name,
            productCategory: 'Plywood',
            quantity: 10,
            warrantyYears: 25,
            policyId: policyClubPrime.id
          }
        ]
      }
    }
  });

  // Warranty 2: Customer 2, Dealer 2, Mixed Products
  const warranty2 = await prisma.warranty.create({
    data: {
      warrantyNumber: 'WAR-2025-002',
      customerName: customer2.name,
      mobileNumber: customer2.mobileNumber || '',
      email: customer2.email,
      address: '456, Customer Address, Delhi',
      city: 'Delhi',
      state: 'Delhi',
      pincode: '110001',
      invoiceNumber: 'INV-002',
      invoiceDate: new Date('2025-02-01'),
      invoiceAmount: 75000,
      dealerId: dealer2.id,
      dealerCode: dealer2.dealerCode,
      dealerName: dealer2.dealerName,
      userId: customer2.id,
      status: 'PENDING',
      warrantyPeriod: 15, // Max period or specific logic
      submittedDate: new Date('2025-02-02'),
      products: {
        create: [
          {
            productId: sainik710.id,
            productName: sainik710.name,
            productCategory: 'Plywood',
            quantity: 20,
            warrantyYears: 15,
            policyId: policySainik.id
          },
          {
            productId: lookbook.id,
            productName: lookbook.name,
            productCategory: 'Laminates',
            quantity: 5,
            warrantyYears: 10
          }
        ]
      }
    }
  });

  console.log('✅ Database seeding completed successfully!');
  console.log('\n📊 Created:');
  console.log(`- 1 Admin user`);
  console.log(`- 2 Dealer users with dealer profiles`);
  console.log(`- 2 Customer users`);
  console.log(`- ${products.length} Products`);
  console.log(`- ${policies.length} Warranty Policies`);
  console.log(`- 2 Warranties with WarrantyProducts`);
  console.log('\n🔐 Test Credentials:');
  console.log('Admin: admin@centuryply.com / admin123');
  console.log('MIS: mis@centuryply.com / mis123');
  console.log('Dealer: rajesh@mumbaiwood.com / dealer123');
  console.log('Customer: vikram.singh@email.com / customer123');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
