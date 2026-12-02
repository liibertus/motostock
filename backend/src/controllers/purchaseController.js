const { z } = require('zod');
const prisma = require('../config/db');
const generateRefCode = require('../utils/generateRefCode');

const purchaseSchema = z.object({
  supplier_id: z.coerce.number().int().positive('Supplier wajib dipilih'),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity_in: z.coerce.number().int().positive('Jumlah masuk minimal 1'),
        unit_purchase_price: z.coerce.number().nonnegative(),
      })
    )
    .min(1, 'Minimal 1 barang harus dimasukkan'),
});

// GET /api/purchases
exports.getPurchases = async (req, res) => {
  try {
    const purchases = await prisma.purchases.findMany({
      include: {
        suppliers: { select: { supplier_id: true, supplier_name: true, supplier_code: true } },
        users: { select: { user_id: true, full_name: true, username: true } },
        purchase_details: {
          include: { products: { select: { sku_code: true, product_name: true, unit: true } } },
        },
      },
      orderBy: { purchase_id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Data transaksi pembelian berhasil diambil.',
      data: purchases,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/purchases
exports.createPurchase = async (req, res) => {
  try {
    const parsed = purchaseSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const { supplier_id, notes, items } = parsed.data;
    const po_number = generateRefCode('PO');

    const result = await prisma.$transaction(async (tx) => {
      let total_cost = 0;
      const detailRows = items.map((item) => {
        const subtotal_cost = item.quantity_in * item.unit_purchase_price;
        total_cost += subtotal_cost;
        return { ...item, subtotal_cost };
      });

      const purchase = await tx.purchases.create({
        data: {
          po_number,
          supplier_id,
          user_id: req.user.id,
          purchase_date: new Date(),
          total_cost,
          status: 'completed',
          notes: notes || null,
          purchase_details: {
            create: detailRows,
          },
        },
        include: {
          suppliers: { select: { supplier_name: true } },
          purchase_details: { include: { products: { select: { sku_code: true, product_name: true } } } },
        },
      });

      for (const item of detailRows) {
        const updatedProduct = await tx.products.update({
          where: { product_id: item.product_id },
          data: {
            current_stock: { increment: item.quantity_in },
            purchase_price: item.unit_purchase_price,
            updated_at: new Date(),
          },
        });

        await tx.stock_logs.create({
          data: {
            product_id: item.product_id,
            user_id: req.user.id,
            movement_type: 'purchase',
            quantity_change: item.quantity_in,
            stock_after: updatedProduct.current_stock,
            reference_code: po_number,
            notes: notes || 'Barang masuk (Pembelian)',
          },
        });
      }

      return purchase;
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi pembelian berhasil dicatat dan stok bertambah.',
      data: result,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};