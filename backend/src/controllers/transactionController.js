const { z } = require('zod');
const prisma = require('../config/db');
const generateRefCode = require('../utils/generateRefCode');

const transactionSchema = z.object({
  customer_id: z.coerce.number().int().positive('Pelanggan wajib dipilih'),
  payment_method: z.string().optional(),
  amount_paid: z.coerce.number().nonnegative().optional(),
  notes: z.string().optional(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive('Jumlah keluar minimal 1'),
      })
    )
    .min(1, 'Minimal 1 barang harus dimasukkan'),
});

// GET /api/transactions
exports.getTransactions = async (req, res) => {
  try {
    const transactions = await prisma.transactions.findMany({
      include: {
        customers: { select: { customer_id: true, customer_name: true, customer_code: true } },
        users: { select: { user_id: true, full_name: true, username: true } },
        transaction_details: {
          include: { products: { select: { sku_code: true, product_name: true, unit: true } } },
        },
      },
      orderBy: { transaction_id: 'desc' },
    });

    return res.json({
      success: true,
      message: 'Data transaksi penjualan berhasil diambil.',
      data: transactions,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/transactions
exports.createTransaction = async (req, res) => {
  try {
    const parsed = transactionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0].message });
    }

    const { customer_id, payment_method, amount_paid, notes, items } = parsed.data;
    const invoice_number = generateRefCode('INV');

    const result = await prisma.$transaction(async (tx) => {
      let total_amount = 0;
      const detailRows = [];

      for (const item of items) {
        const product = await tx.products.findUnique({ where: { product_id: item.product_id } });
        if (!product) {
          throw new Error(`Barang ID ${item.product_id} tidak ditemukan.`);
        }
        if (product.current_stock < item.quantity) {
          throw new Error(
            `Stok ${product.product_name} tidak cukup (tersisa ${product.current_stock}, diminta ${item.quantity}).`
          );
        }

        const unit_price_at_sale = Number(product.selling_price);
        const subtotal = unit_price_at_sale * item.quantity;
        total_amount += subtotal;

        detailRows.push({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price_at_sale,
          subtotal,
        });
      }

      const paid = amount_paid !== undefined ? amount_paid : total_amount;
      const change_amount = Math.max(0, paid - total_amount);

      const trx = await tx.transactions.create({
        data: {
          invoice_number,
          user_id: req.user.id,
          customer_id,
          transaction_date: new Date(),
          total_amount,
          amount_paid: paid,
          change_amount,
          payment_method: payment_method || 'cash',
          status: 'completed',
          notes: notes || null,
          transaction_details: {
            create: detailRows,
          },
        },
        include: {
          customers: { select: { customer_name: true } },
          transaction_details: { include: { products: { select: { sku_code: true, product_name: true } } } },
        },
      });

      for (const d of detailRows) {
        const updatedProduct = await tx.products.update({
          where: { product_id: d.product_id },
          data: {
            current_stock: { decrement: d.quantity },
            updated_at: new Date(),
          },
        });

        await tx.stock_logs.create({
          data: {
            product_id: d.product_id,
            user_id: req.user.id,
            movement_type: 'sale',
            quantity_change: -d.quantity,
            stock_after: updatedProduct.current_stock,
            reference_code: invoice_number,
            notes: notes || 'Barang keluar (Penjualan)',
          },
        });
      }

      return trx;
    });

    return res.status(201).json({
      success: true,
      message: 'Transaksi penjualan berhasil dicatat dan stok berkurang.',
      data: result,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};