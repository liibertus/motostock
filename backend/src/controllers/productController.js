const { z } = require('zod');
const prisma = require('../config/db');

const productSchema = z.object({
  category_id: z.coerce.number().int().positive('Kategori wajib dipilih'),
  supplier_id: z.coerce.number().int().positive('Supplier wajib dipilih'),
  sku_code: z.string().min(2, 'Kode SKU wajib diisi'),
  product_name: z.string().min(2, 'Nama barang wajib diisi'),
  vehicle_type: z.enum(['Matic', 'Bebek', 'Sport', 'Universal']).optional(),
  compatible_motor: z.string().optional(),
  purchase_price: z.coerce.number().nonnegative(),
  selling_price: z.coerce.number().nonnegative(),
  current_stock: z.coerce.number().int().nonnegative().optional(),
  damaged_stock: z.coerce.number().int().nonnegative().optional(),
  minimum_stock: z.coerce.number().int().nonnegative().optional(),
  unit: z.string().optional(),
});

const getStockStatus = (current, min) => {
  if (current <= Math.floor(min / 2) || current === 0) return 'Kritis';
  if (current <= min) return 'Menipis';
  return 'Aman';
};

// GET /api/products/categories
exports.getCategories = async (req, res) => {
  try {
    const categories = await prisma.categories.findMany({
      orderBy: { category_name: 'asc' },
    });
    return res.json({
      success: true,
      message: 'Daftar kategori berhasil diambil.',
      data: categories,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/products/categories
exports.createCategory = async (req, res) => {
  try {
    const { category_name } = req.body;
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi.' });
    }
    const category = await prisma.categories.create({
      data: { category_name: category_name.trim() },
    });
    return res.status(201).json({
      success: true,
      message: 'Kategori berhasil ditambahkan.',
      data: category,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Nama kategori sudah ada.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/products/categories/:id
exports.updateCategory = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { category_name } = req.body;

    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID kategori tidak valid.' });
    }
    if (!category_name || !category_name.trim()) {
      return res.status(400).json({ success: false, message: 'Nama kategori wajib diisi.' });
    }

    const updated = await prisma.categories.update({
      where: { category_id: id },
      data: { category_name: category_name.trim() },
    });

    return res.json({
      success: true,
      message: 'Kategori berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Nama kategori sudah ada.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/products/categories/:id
exports.deleteCategory = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID kategori tidak valid.' });
    }

    const usedCount = await prisma.products.count({
      where: { category_id: id },
    });

    if (usedCount > 0) {
      return res.status(400).json({
        success: false,
        message: `Kategori tidak bisa dihapus karena masih digunakan oleh ${usedCount} barang.`,
      });
    }

    await prisma.categories.delete({
      where: { category_id: id },
    });

    return res.json({
      success: true,
      message: 'Kategori berhasil dihapus.',
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Kategori tidak ditemukan.' });
    }
    if (error.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Kategori tidak bisa dihapus karena masih digunakan oleh data barang.',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/products
exports.getProducts = async (req, res) => {
  try {
    const { search, vehicle_type, category_id, status } = req.query;

    const where = {};
    if (search) {
      where.OR = [
        { sku_code: { contains: search } },
        { product_name: { contains: search } },
        { compatible_motor: { contains: search } },
      ];
    }
    if (vehicle_type && vehicle_type !== 'Semua') {
      where.vehicle_type = vehicle_type;
    }
    if (category_id) {
      where.category_id = Number(category_id);
    }

    const products = await prisma.products.findMany({
      where,
      include: {
        categories: { select: { category_id: true, category_name: true } },
        suppliers: { select: { supplier_id: true, supplier_name: true, lead_time_days: true } },
      },
      orderBy: { product_id: 'desc' },
    });

    const mapped = products.map((p) => ({
      ...p,
      purchase_price: Number(p.purchase_price),
      selling_price: Number(p.selling_price),
      moving_avg_daily: Number(p.moving_avg_daily),
      stock_status: getStockStatus(p.current_stock, p.minimum_stock),
    }));

    const filtered = status ? mapped.filter((p) => p.stock_status === status) : mapped;

    return res.json({
      success: true,
      message: 'Data barang berhasil diambil.',
      data: filtered,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/products/:id
exports.getProductById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const product = await prisma.products.findUnique({
      where: { product_id: id },
      include: { categories: true, suppliers: true },
    });

    if (!product) {
      return res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
    }

    return res.json({
      success: true,
      message: 'Detail barang berhasil diambil.',
      data: {
        ...product,
        purchase_price: Number(product.purchase_price),
        selling_price: Number(product.selling_price),
        moving_avg_daily: Number(product.moving_avg_daily),
        stock_status: getStockStatus(product.current_stock, product.minimum_stock),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/products
exports.createProduct = async (req, res) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const created = await prisma.products.create({
      data: parsed.data,
      include: { categories: true, suppliers: true },
    });

    return res.status(201).json({
      success: true,
      message: 'Barang berhasil ditambahkan.',
      data: created,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Kode SKU sudah terdaftar.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/products/:id
exports.updateProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const updated = await prisma.products.update({
      where: { product_id: id },
      data: { ...parsed.data, updated_at: new Date() },
      include: { categories: true, suppliers: true },
    });

    return res.json({
      success: true,
      message: 'Data barang berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/products/:id
exports.deleteProduct = async (req, res) => {
  try {
    const id = Number(req.params.id);
    await prisma.products.delete({ where: { product_id: id } });
    return res.json({ success: true, message: 'Barang berhasil dihapus.' });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Barang tidak ditemukan.' });
    }
    if (error.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Barang tidak bisa dihapus karena sudah memiliki riwayat transaksi.',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};