import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client';
import { Role } from '../../src/generated/prisma/enums';
import bcrypt from 'bcrypt';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

async function main(): Promise<void> {
  console.log('🌱 Seeding database...');

  // ==========================
  // Admin User
  // ==========================
  const hashedPassword = await bcrypt.hash('admin123', 10);

  await prisma.users.create({
    data: {
      name: 'Administrator',
      email: 'admin@wms.com',
      password: hashedPassword,
      role: Role.ADMIN,
    },
  });

  // ==========================
  // Categories
  // ==========================
  const elektronik = await prisma.categories.create({
    data: {
      name: 'Elektronik',
      description: 'Produk elektronik',
    },
  });

  const furniture = await prisma.categories.create({
    data: {
      name: 'Furniture',
      description: 'Perabot rumah',
    },
  });

  const atk = await prisma.categories.create({
    data: {
      name: 'ATK',
      description: 'Alat Tulis Kantor',
    },
  });

  // ==========================
  // Locations
  // ==========================
  const rakA1 = await prisma.locations.create({
    data: {
      name: 'Rak A1',
      code: 'A1',
    },
  });

  const rakA2 = await prisma.locations.create({
    data: {
      name: 'Rak A2',
      code: 'A2',
    },
  });

  const gudangB1 = await prisma.locations.create({
    data: {
      name: 'Gudang B1',
      code: 'B1',
    },
  });

  // ==========================
  // Products
  // ==========================
  await prisma.products.createMany({
    data: [
      {
        name: 'Laptop ASUS',
        sku: 'SKU001',
        description: 'Laptop ASUS',
        stock: 20,
        minimumStock: 5,
        categoryId: elektronik.id,
        locationId: rakA1.id,
      },
      {
        name: 'Mouse Logitech',
        sku: 'SKU002',
        description: 'Mouse Wireless',
        stock: 50,
        minimumStock: 10,
        categoryId: elektronik.id,
        locationId: rakA1.id,
      },
      {
        name: 'Meja Kantor',
        sku: 'SKU003',
        description: 'Meja kerja',
        stock: 10,
        minimumStock: 2,
        categoryId: furniture.id,
        locationId: rakA2.id,
      },
      {
        name: 'Kursi Kantor',
        sku: 'SKU004',
        description: 'Kursi ergonomis',
        stock: 15,
        minimumStock: 3,
        categoryId: furniture.id,
        locationId: gudangB1.id,
      },
      {
        name: 'Pulpen',
        sku: 'SKU005',
        description: 'Pulpen Biru',
        stock: 200,
        minimumStock: 20,
        categoryId: atk.id,
        locationId: gudangB1.id,
      },
    ],
  });

  console.log('✅ Database seeded successfully!');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
