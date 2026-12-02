const { z } = require('zod');
const prisma = require('../config/db');

const customerSchema = z.object({
  customer_code: z.string().min(2, 'Kode pelanggan wajib diisi'),
  customer_name: z.string().min(2, 'Nama pelanggan wajib diisi'),
  phone_number: z.string().optional(),
  email: z.string().email('Format email tidak valid').optional().or(z.literal('')),
  address: z.string().optional(),
  customer_type: z.string().optional(),
});

// GET /api/customers
exports.getCustomers = async (req, res) => {
  try {
    const { search } = req.query;
    const where = search
      ? {
          OR: [
            { customer_code: { contains: search } },
            { customer_name: { contains: search } },
          ],
        }
      : {};

    const customers = await prisma.customers.findMany({
      where,
      orderBy: { customer_id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Data pelanggan berhasil diambil.',
      data: customers,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/customers
exports.createCustomer = async (req, res) => {
  try {
    const parsed = customerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const created = await prisma.customers.create({ data: parsed.data });
    return res.status(201).json({
      success: true,
      message: 'Pelanggan berhasil ditambahkan.',
      data: created,
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Kode pelanggan sudah terdaftar.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PUT /api/customers/:id
exports.updateCustomer = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const parsed = customerSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const updated = await prisma.customers.update({
      where: { customer_id: id },
      data: parsed.data,
    });

    return res.json({
      success: true,
      message: 'Data pelanggan berhasil diperbarui.',
      data: updated,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/customers/:id
exports.deleteCustomer = async (req, res) => {
  try {
    const id = Number(req.params.id);
    await prisma.customers.delete({ where: { customer_id: id } });
    return res.json({ success: true, message: 'Pelanggan berhasil dihapus.' });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};