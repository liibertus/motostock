const { z } = require('zod');
const prisma = require('../config/db');

const supplierSchema = z.object({
  supplier_code: z.string().min(2, 'Kode supplier wajib diisi'),
  supplier_name: z.string().min(2, 'Nama supplier wajib diisi'),
  contact_person: z.string().optional(),
  phone_number: z.string().optional(),
  email: z.string().email('Format email tidak valid').optional().or(z.literal('')),
  address: z.string().optional(),
  region_type: z.string().optional(),
  lead_time_days: z.coerce.number().int().positive().optional(),
  main_items: z.string().optional(),
  performance_rating: z.coerce.number().int().min(0).max(100).optional(),
});

// GET /api/suppliers
exports.getSuppliers = async (req, res) => {
  try {
    const { search, region_type } = req.query;
    const where = {};

    if (search) {
      where.OR = [
        { supplier_code: { contains: search } },
        { supplier_name: { contains: search } },
        { address: { contains: search } },
        { main_items: { contains: search } },
      ];
    }
    if (region_type && region_type !== 'Semua') {
      where.region_type = region_type;
    }

    const suppliers = await prisma.suppliers.findMany({
      where,
      include: {
        _count: { select: { products: true, purchases: true } },
      },
      orderBy: { supplier_id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Data supplier berhasil diambil.',
      data: suppliers,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/suppliers/:id
exports.getSupplierById = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const supplier = await prisma.suppliers.findUnique({
      where: { supplier_id: id },
      include: { products: true },
    });

    if (!supplier) {
      return res.status(404).json({ success: false, message: 'Supplier tidak ditemukan.' });
    }

    return res.json({
      success: true,
      message: 'Detail supplier berhasil diambil.',
      data: supplier,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/suppliers
exports.createSupplier = async (req, res) => {
  try {
    const parsed = supplierSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const created = await prisma.suppliers.create({ data: parsed.data });
    return res.status(201).json({
      success: true,
      message: 'Supplier berhasil ditambahkan.',
      data: created,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Kode supplier sudah terdaftar.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/suppliers/:id
exports.updateSupplier = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = supplierSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const updated = await prisma.suppliers.update({
      where: { supplier_id: id },
      data: parsed.data,
    });

    return res.json({
      success: true,
      message: 'Data supplier berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Supplier tidak ditemukan.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/suppliers/:id
exports.deleteSupplier = async (req, res) => {
  try {
    const id = Number(req.params.id);
    await prisma.suppliers.delete({ where: { supplier_id: id } });
    return res.json({ success: true, message: 'Supplier berhasil dihapus.' });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Supplier tidak ditemukan.' });
    }
    if (error.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Supplier tidak bisa dihapus karena masih terhubung ke data barang/pembelian.',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};