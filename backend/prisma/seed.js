const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const adminPassword = await bcrypt.hash('admin123', 10);
  const staffPassword = await bcrypt.hash('staf123', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@motostock.com' },
    update: {},
    create: {
      name: 'Pemilik Bengkel (Admin)',
      email: 'admin@motostock.com',
      password: adminPassword,
      role: 'ADMIN',
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: 'staf@motostock.com' },
    update: {},
    create: {
      name: 'Staf Operasional',
      email: 'staf@motostock.com',
      password: staffPassword,
      role: 'STAFF',
    },
  });

  let sup1 = await prisma.supplier.findFirst({ where: { name: 'PT Sumber Sparepart Nusantara' } });
  if (!sup1) {
    sup1 = await prisma.supplier.create({
      data: {
        name: 'PT Sumber Sparepart Nusantara',
        phone: '081234567890',
        address: 'Jl. Bypass Padang No. 12',
        leadTimeDays: 2,
      },
    });
  }

  let sup2 = await prisma.supplier.findFirst({ where: { name: 'CV Jaya Motor Parts' } });
  if (!sup2) {
    sup2 = await prisma.supplier.create({
      data: {
        name: 'CV Jaya Motor Parts',
        phone: '082345678901',
        address: 'Jl. Khatib Sulaiman No. 45',
        leadTimeDays: 4,
      },
    });
  }

  const itemsData = [
    { sku: 'OLI-MPX2-08', name: 'Oli Mesin MPX2 0.8L', category: 'Oli & Pelumas', motorcycleType: 'Honda Matic (Beat/Vario/Scoopy)', unit: 'botol', price: 58000, stock: 8, minStock: 10, supplierId: sup1.id },
    { sku: 'KMP-REM-BT', name: 'Kampas Rem Depan', category: 'Sistem Rem', motorcycleType: 'Honda Beat / Vario', unit: 'set', price: 45000, stock: 4, minStock: 8, supplierId: sup1.id },
    { sku: 'BSI-NGK-C7', name: 'Busi NGK CPR9EA-9', category: 'Pengapian', motorcycleType: 'Universal Bebek & Matic', unit: 'pcs', price: 22000, stock: 25, minStock: 10, supplierId: sup1.id },
    { sku: 'SPN-STD-UN', name: 'Spion Standar Hitam', category: 'Aksesoris', motorcycleType: 'Honda / Yamaha Universal', unit: 'pasang', price: 65000, stock: 12, minStock: 4, supplierId: sup2.id },
    { sku: 'SHK-BLK-VR', name: 'Shockbreaker Belakang', category: 'Suspensi', motorcycleType: 'Honda Vario 125/150', unit: 'pcs', price: 215000, stock: 6, minStock: 3, supplierId: sup2.id },
  ];

  const createdItems = [];
  for (const item of itemsData) {
    const saved = await prisma.item.upsert({
      where: { sku: item.sku },
      update: {},
      create: item,
    });
    createdItems.push(saved);
  }

  const now = new Date();
  for (let day = 7; day >= 1; day--) {
    const trxDate = new Date(now);
    trxDate.setDate(now.getDate() - day);

    await prisma.stockTransaction.upsert({
      where: { refCode: `OUT-SEED-OLI-D${day}` },
      update: {},
      create: {
        refCode: `OUT-SEED-OLI-D${day}`,
        type: 'OUT',
        itemId: createdItems[0].id,
        userId: staff.id,
        quantity: 3 + (day % 2),
        notes: 'Servis rutin harian',
        transactionDate: trxDate,
      },
    });
  }

  console.log('Seed berhasil! Akun siap pakai:', { admin: admin.email, staff: staff.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
