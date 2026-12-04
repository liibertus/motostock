const { z } = require('zod');
const prisma = require('../config/db');
const generateRefCode = require('../utils/generateRefCode');

const transactionSchema = z.object({
  customer_id: z.coerce.number().int().positive().optional().nullable(),
  customer_info: z
    .object({
      customer_name: z.string().trim().optional(),
      phone_number: z.string().trim().optional(),
      address: z.string().trim().optional(),
    })
    .optional(),
  payment_type: z.enum(['cash', 'credit']).optional().default('cash'),
  payment_method: z.enum(['cash', 'transfer', 'qris']).optional().default('cash'),
  amount_paid: z.coerce.number().nonnegative().optional(),
  dp_amount: z.coerce.number().nonnegative().optional().default(0),
  tenor_months: z.coerce.number().int().nonnegative().optional().default(0),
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
        customers: {
          select: {
            customer_id: true,
            customer_name: true,
            customer_code: true,
            phone_number: true,
            address: true,
          },
        },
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

    const {
      customer_id,
      customer_info,
      payment_type,
      payment_method,
      amount_paid,
      dp_amount,
      tenor_months,
      notes,
      items,
    } = parsed.data;

    const isCredit = payment_type === 'credit';
    const invoice_number = generateRefCode('INV');

    let resolvedCustomerId = customer_id ? Number(customer_id) : null;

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

      if (resolvedCustomerId) {
        const cust = await prisma.customers.findUnique({ where: { customer_id: resolvedCustomerId } });
        if (!cust) {
          return res.status(404).json({ success: false, message: 'Pelanggan tidak ditemukan.' });
        }
        const finalName = customer_info?.customer_name?.trim() || cust.customer_name;
        const finalPhone = customer_info?.phone_number?.trim() || cust.phone_number;
        const finalAddress = customer_info?.address?.trim() || cust.address;

        if (!finalName || finalName.toLowerCase() === 'pelanggan umum' || !finalPhone || !finalAddress) {
          return res.status(400).json({
            success: false,
            message: 'Transaksi kredit wajib menyertakan Nama, No. HP, dan Alamat pelanggan yang lengkap.',
          });
        }

        if (customer_info?.phone_number || customer_info?.address) {
          await prisma.customers.update({
            where: { customer_id: resolvedCustomerId },
            data: {
              customer_name: finalName,
              phone_number: finalPhone,
              address: finalAddress,
            },
          });
        }
      } else {
        const cName = customer_info?.customer_name?.trim();
        const cPhone = customer_info?.phone_number?.trim();
        const cAddr = customer_info?.address?.trim();
        if (!cName || !cPhone || !cAddr) {
          return res.status(400).json({
            success: false,
            message: 'Untuk transaksi kredit, isi lengkap Nama, No. HP, dan Alamat pelanggan.',
          });
        }
        const createdCust = await prisma.customers.create({
          data: {
            customer_code: generateRefCode('CUST'),
            customer_name: cName,
            phone_number: cPhone,
            address: cAddr,
            customer_type: 'retail',
          },
        });
        resolvedCustomerId = createdCust.customer_id;
      }
    } else if (!resolvedCustomerId) {
      let walkIn = await prisma.customers.findFirst({
        where: { customer_code: 'CUST-UMUM' },
      });
      if (!walkIn) {
        walkIn = await prisma.customers.create({
          data: {
            customer_code: 'CUST-UMUM',
            customer_name: 'Pelanggan Umum',
            customer_type: 'retail',
          },
        });
      }
      resolvedCustomerId = walkIn.customer_id;
    }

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

      if (isCredit && dp_amount >= total_amount) {
        throw new Error('DP kredit harus lebih kecil dari total tagihan. Gunakan metode Lunas jika bayar penuh.');
      }

      const paid = isCredit
        ? dp_amount
        : amount_paid !== undefined
          ? amount_paid
          : total_amount;
      const change_amount = isCredit ? 0 : Math.max(0, paid - total_amount);
      const due_date = isCredit
        ? (() => {
            const d = new Date();
            d.setMonth(d.getMonth() + tenor_months);
            return d;
          })()
        : null;

      const trx = await tx.transactions.create({
        data: {
          invoice_number,
          user_id: req.user.id,
          customer_id: resolvedCustomerId,
          transaction_date: new Date(),
          total_amount,
          amount_paid: paid,
          change_amount,
          payment_type,
          dp_amount: isCredit ? dp_amount : 0,
          tenor_months: isCredit ? tenor_months : 0,
          paid_installments: isCredit ? 1 : 0,
          due_date,
          payment_method: payment_method || 'cash',
          status: isCredit ? 'pending' : 'completed',
          notes: notes || null,
          transaction_details: {
            create: detailRows,
          },
        },
        include: {
          customers: { select: { customer_name: true, phone_number: true, address: true } },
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
            notes: notes || (isCredit ? 'Penjualan Kredit (Piutang)' : 'Barang keluar (Penjualan)'),
          },
        });
      }

      return trx;
    });

    return res.status(201).json({
      success: true,
      message: isCredit
        ? 'Transaksi penjualan kredit (piutang) berhasil dicatat (DP Bulan 1 masuk).'
        : 'Transaksi penjualan berhasil dicatat dan stok berkurang.',
      data: result,
    });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

// PATCH /api/transactions/:id/pay
exports.payTransactionReceivable = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const mode = req.body.mode === 'full' ? 'full' : 'installment';

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ success: false, message: 'ID transaksi tidak valid.' });
    }

    const trx = await prisma.transactions.findUnique({ where: { transaction_id: id } });
    if (!trx) {
      return res.status(404).json({ success: false, message: 'Transaksi tidak ditemukan.' });
    }

    const total = Number(trx.total_amount || 0);
    const currentPaid = Number(trx.amount_paid || 0);
    const remaining = Math.max(0, total - currentPaid);
    const tenor = Math.max(1, Number(trx.tenor_months || 1));
    const currentInstallment = Number(trx.paid_installments || 0);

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

    const updated = await prisma.transactions.update({
      where: { transaction_id: id },
      data: {
        amount_paid: nextPaid,
        paid_installments: nextInstallment,
        status: isNowLunas ? 'completed' : 'pending',
      },
    });

    return res.json({
      success: true,
      message: isNowLunas
        ? `Piutang ${trx.invoice_number} telah lunas sepenuhnya.`
        : `Cicilan ke-${nextInstallment} (Rp ${Math.round(payAmt).toLocaleString('id-ID')}) untuk ${trx.invoice_number} berhasil dicatat.`,
      data: updated,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};