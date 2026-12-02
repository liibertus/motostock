const { z } = require('zod');
const prisma = require('../config/db');
const generateRefCode = require('../utils/generateRefCode');

const returnSchema = z.object({
  transaction_id: z.coerce.number().int().positive('ID transaksi asal wajib diisi'),
  return_reason: z.string().min(2, 'Alasan retur wajib diisi'),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity_returned: z.coerce.number().int().positive('Jumlah retur minimal 1'),
        item_condition: z.enum(['good', 'damaged', 'defective']),
      })
    )
    .min(1, 'Minimal 1 barang diretur'),
});

// GET /api/returns
exports.getReturns = async (req, res) => {
  try {
    const returns = await prisma.returns.findMany({
      include: {
        transactions: { select: { transaction_id: true, invoice_number: true } },
        users: { select: { user_id: true, full_name: true } },
        return_details: {
          include: { products: { select: { sku_code: true, product_name: true, unit: true } } },
        },
      },
      orderBy: { return_id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Data retur barang berhasil diambil.',
      data: returns,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/returns
exports.createReturn = async (req, res) => {
  try {
    const parsed = returnSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const { transaction_id, return_reason, items } = parsed.data;
    const return_number = generateRefCode('RTN');

    const result = await prisma.$transaction(async (tx) => {
      let total_refund = 0;
      const detailRows = [];

      for (const item of items) {
        const product = await tx.products.findUnique({ where: { product_id: item.product_id } });
        if (!product) {
          throw new Error(`Barang ID ${item.product_id} tidak ditemukan.`);
        }

        const subtotal_refund = Number(product.selling_price) * item.quantity_returned;
        total_refund += subtotal_refund;

        detailRows.push({
          product_id: item.product_id,
          quantity_returned: item.quantity_returned,
          item_condition: item.item_condition,
          subtotal_refund,
        });
      }

      const ret = await tx.returns.create({
        data: {
          return_number,
          transaction_id,
          user_id: req.user.id,
          return_date: new Date(),
          return_reason,
          total_refund,
          status: 'completed',
          return_details: {
            create: detailRows,
          },
        },
        include: {
          return_details: { include: { products: { select: { sku_code: true, product_name: true } } } },
        },
      });

      for (const d of detailRows) {
        const isGood = d.item_condition === 'good';
        const updatedProduct = await tx.products.update({
          where: { product_id: d.product_id },
          data: isGood
            ? { current_stock: { increment: d.quantity_returned }, updated_at: new Date() }
            : { damaged_stock: { increment: d.quantity_returned }, updated_at: new Date() },
        });

        await tx.stock_logs.create({
          data: {
            product_id: d.product_id,
            user_id: req.user.id,
            movement_type: 'return',
            quantity_change: isGood ? d.quantity_returned : 0,
            stock_after: updatedProduct.current_stock,
            reference_code: return_number,
            notes: `Retur (${d.item_condition}): ${return_reason}`,
          },
        });
      }

      return ret;
    });

    return res.status(201).json({
      success: true,
      message: 'Retur barang berhasil diproses (Layak Jual & Rusak terpisah).',
      data: result,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};