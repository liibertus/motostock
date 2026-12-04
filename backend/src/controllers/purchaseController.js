const { z } = require('zod');
const prisma = require('../config/db');
const generateRefCode = require('../utils/generateRefCode');

const purchaseSchema = z.object({
  supplier_id: z.coerce.number().int().positive('Supplier wajib dipilih'),
  payment_type: z.enum(['cash', 'credit']).optional().default('cash'),
  dp_amount: z.coerce.number().nonnegative().optional().default(0),
  tenor_months: z.coerce.number().int().nonnegative().optional().default(0),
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

    const { supplier_id, payment_type, dp_amount, tenor_months, notes, items } = parsed.data;
    const po_number = generateRefCode('PO');

    let total_cost = 0;
    const detailRows = items.map((item) => {
      const subtotal_cost = item.quantity_in * item.unit_purchase_price;
      total_cost += subtotal_cost;
      return { ...item, subtotal_cost };
    });

    const isCredit = payment_type === 'credit';
    if (isCredit) {
      if (tenor_months < 2) {
        return res.status(400).json({
          success: false,
          message: 'Tenor kredit minimal 2 bulan (DP terhitung sebagai bulan ke-1).',
        });
      }
      if (dp_amount <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Transaksi kredit wajib membayar DP (terhitung sebagai cicilan bulan ke-1).',
        });
      }
      if (dp_amount >= total_cost) {
        return res.status(400).json({
          success: false,
          message: 'DP kredit harus lebih kecil dari total pembelian. Gunakan Lunas jika bayar penuh.',
        });
      }
    }

    const paid_amount = isCredit ? dp_amount : total_cost;
    const paid_installments = isCredit ? 1 : 0;
    const status = isCredit ? 'pending' : 'completed';
    const due_date = isCredit
      ? (() => {
          const d = new Date();
          d.setMonth(d.getMonth() + tenor_months);
          return d;
        })()
      : null;

    const result = await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchases.create({
        data: {
          po_number,
          supplier_id,
          user_id: req.user.id,
          purchase_date: new Date(),
          total_cost,
          payment_type,
          dp_amount: isCredit ? dp_amount : 0,
          paid_amount,
          tenor_months: isCredit ? tenor_months : 0,
          paid_installments,
          due_date,
          status,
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
            notes: notes || (isCredit ? 'Barang masuk (Pembelian Kredit)' : 'Barang masuk (Pembelian)'),
          },
        });
      }

      return purchase;
    });

    return res.status(201).json({
      success: true,
      message: isCredit
        ? 'Transaksi pembelian kredit (hutang) berhasil dicatat (DP Bulan 1 masuk).'
        : 'Transaksi pembelian berhasil dicatat dan stok bertambah.',
      data: result,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// PATCH /api/purchases/:id/pay
exports.payPurchaseDebt = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const mode = req.body.mode === 'full' ? 'full' : 'installment';

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID pembelian tidak valid.' });
    }

    const purchase = await prisma.purchases.findUnique({ where: { purchase_id: id } });
    if (!purchase) {
      return res.status(404).json({ success: false, message: 'Data pembelian tidak ditemukan.' });
    }

    const total = Number(purchase.total_cost || 0);
    const currentPaid = Number(purchase.paid_amount || 0);
    const remaining = Math.max(0, total - currentPaid);
    const tenor = Math.max(1, Number(purchase.tenor_months || 1));
    const currentInstallment = Number(purchase.paid_installments || 0);

    let payAmt = Number(req.body.amount || 0);
    if (mode === 'full') {
      payAmt = remaining;
    } else if (payAmt <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Nominal pembayaran cicilan harus lebih dari 0.',
      });
    }

    const nextPaid = Math.min(total, currentPaid + payAmt);
    const isNowLunas = nextPaid >= total;
    const nextInstallment = isNowLunas
      ? tenor
      : Math.min(tenor, currentInstallment + 1);

    const updated = await prisma.purchases.update({
      where: { purchase_id: id },
      data: {
        paid_amount: nextPaid,
        paid_installments: nextInstallment,
        status: isNowLunas ? 'completed' : 'pending',
      },
    });

    return res.json({
      success: true,
      message: isNowLunas
        ? `Hutang PO ${purchase.po_number} telah lunas sepenuhnya.`
        : `Pembayaran cicilan ke-${nextInstallment} (Rp ${Math.round(payAmt).toLocaleString('id-ID')}) untuk PO ${purchase.po_number} berhasil dicatat.`,
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};